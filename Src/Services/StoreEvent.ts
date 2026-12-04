// Persists response events in IndexedDB; the event log is the single source of truth for learner state.
import { openDB, type IDBPDatabase } from "idb";
import type { EventResponse } from "../Domain/Types";

const nameDatabase = "learnchinese";
const nameStore = "events";

/** Deep-copies an event into plain data (strips Vue proxies, which IndexedDB cannot clone). */
function copyPlain(event: EventResponse): EventResponse {
  return JSON.parse(JSON.stringify(event)) as EventResponse;
}

/** IndexedDB-backed append-only event log. */
export class StoreEvent {
  private database: Promise<IDBPDatabase> | null = null;

  /** Appends an event and returns it with its assigned id. */
  async addEvent(event: EventResponse): Promise<EventResponse> {
    const db = await this.openDatabase();
    const { id: _ignored, ...rest } = copyPlain(event);
    void _ignored;
    const id = (await db.add(nameStore, rest)) as number;
    return { ...rest, id };
  }

  /** Returns all events ordered by timestamp. */
  async listEvents(): Promise<EventResponse[]> {
    const db = await this.openDatabase();
    return (await db.getAllFromIndex(nameStore, "timestamp")) as EventResponse[];
  }

  /** Replaces the whole log (used for restoring a backup). */
  async replaceEvents(events: readonly EventResponse[]): Promise<void> {
    const db = await this.openDatabase();
    const transaction = db.transaction(nameStore, "readwrite");
    await transaction.store.clear();
    for (const event of events) {
      const { id: _ignored, ...rest } = copyPlain(event);
      void _ignored;
      await transaction.store.add(rest);
    }
    await transaction.done;
  }

  /** Deletes all events. */
  async clearEvents(): Promise<void> {
    const db = await this.openDatabase();
    await db.clear(nameStore);
  }

  private openDatabase(): Promise<IDBPDatabase> {
    this.database ??= openDB(nameDatabase, 1, {
      upgrade(db) {
        const store = db.createObjectStore(nameStore, { keyPath: "id", autoIncrement: true });
        store.createIndex("timestamp", "timestamp");
      },
    });
    return this.database;
  }
}
