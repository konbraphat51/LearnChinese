// Plays Mandarin audio with the Web Speech API, mapping voice slots (trained / alternate / held-out) to device voices.
import type { SlotSpeaker } from "../Domain/ItemTask";

/** A selectable Mandarin voice. */
export interface VoiceOption {
  uri: string;
  name: string;
  lang: string;
}

/** Pitch offsets that make one physical voice sound like different speakers when few voices exist. */
const pitchesBySlot: Record<SlotSpeaker, number> = { trained: 1.0, alternate: 0.8, heldout: 1.2 };

/** Wraps speechSynthesis with voice selection and a promise that always settles. */
export class PlayerSpeech {
  private voices: SpeechSynthesisVoice[] = [];
  private preferences: Record<SlotSpeaker, string> = { trained: "", alternate: "", heldout: "" };

  /** True when the browser exposes speech synthesis at all. */
  get isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  /** True when at least one Mandarin voice is installed. */
  get hasVoiceMandarin(): boolean {
    return this.voices.length > 0;
  }

  /** Loads available voices (waits briefly for the asynchronous voice list on Chrome/Android). */
  async loadVoices(): Promise<void> {
    if (!this.isSupported) return;
    const read = (): SpeechSynthesisVoice[] =>
      window.speechSynthesis
        .getVoices()
        .filter((v) => /^(zh|cmn)/i.test(v.lang) && !/(HK|yue|TW)/i.test(v.lang))
        .sort((a, b) => Number(b.lang.includes("CN")) - Number(a.lang.includes("CN")) || Number(b.localService) - Number(a.localService));
    this.voices = read();
    if (this.voices.length > 0) return;
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 1500);
      window.speechSynthesis.addEventListener(
        "voiceschanged",
        () => {
          window.clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
    this.voices = read();
  }

  /** Lists Mandarin voices for the settings screen. */
  listVoices(): VoiceOption[] {
    return this.voices.map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang }));
  }

  /** Sets preferred voice URIs per slot. */
  setPreferences(preferences: Record<SlotSpeaker, string>): void {
    this.preferences = { ...preferences };
  }

  /** Speaks text with the voice for a slot; resolves with a speaker id once speech ends (or after a timeout). */
  speakText(text: string, slot: SlotSpeaker, rate: number): Promise<string> {
    const { voice, pitch } = this.resolveVoice(slot);
    const speakerId = `${voice?.name ?? "default"}|p${pitch}`;
    if (!this.isSupported) return Promise.resolve(speakerId);
    return new Promise((resolve) => {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang ?? "zh-CN";
      if (voice) utterance.voice = voice;
      utterance.rate = rate;
      utterance.pitch = pitch;
      const finish = (): void => {
        window.clearTimeout(timer);
        resolve(speakerId);
      };
      const timer = window.setTimeout(finish, 1500 + text.length * 600);
      utterance.onend = finish;
      utterance.onerror = finish;
      synth.speak(utterance);
    });
  }

  /** Picks the voice for a slot: explicit preference, else distinct voices in order, else pitch-shifted variants. */
  private resolveVoice(slot: SlotSpeaker): { voice: SpeechSynthesisVoice | undefined; pitch: number } {
    const preferred = this.voices.find((v) => v.voiceURI === this.preferences[slot]);
    const order: SlotSpeaker[] = ["trained", "alternate", "heldout"];
    const voice = preferred ?? this.voices[order.indexOf(slot)] ?? this.voices[0];
    const isShared = order.some((other) => other !== slot && this.peekVoice(other) === voice);
    return { voice, pitch: isShared ? pitchesBySlot[slot] : 1.0 };
  }

  private peekVoice(slot: SlotSpeaker): SpeechSynthesisVoice | undefined {
    const order: SlotSpeaker[] = ["trained", "alternate", "heldout"];
    return this.voices.find((v) => v.voiceURI === this.preferences[slot]) ?? this.voices[order.indexOf(slot)] ?? this.voices[0];
  }
}

/** Shared player instance. */
export const playerSpeech = new PlayerSpeech();
