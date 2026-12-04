// Per-task audio playback state: play count (logged as replays), playing flag and the voice actually used.
import { ref } from "vue";
import type { SlotSpeaker } from "../Domain/ItemTask";
import { playerSpeech } from "../Services/PlayerSpeech";

/** Creates playback state for one task instance. */
export function usePlayback() {
  const count = ref(0);
  const isPlaying = ref(false);
  const speakerId = ref("");

  /** Speaks text with the voice slot and rate of the item. */
  async function playAudio(text: string, slot: SlotSpeaker, rate: number): Promise<void> {
    count.value += 1;
    isPlaying.value = true;
    try {
      speakerId.value = await playerSpeech.speakText(text, slot, rate);
    } finally {
      isPlaying.value = false;
    }
  }

  return { count, isPlaying, speakerId, playAudio };
}
