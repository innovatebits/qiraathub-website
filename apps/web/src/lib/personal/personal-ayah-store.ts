import { useSyncExternalStore } from "react";

/**
 * Read-only view of the signed-in reader's bookmarks and note counts for one surah, plus a command
 * channel, so per-verse buttons can act through `PersonalAyahControls` (the single owner of the
 * offline-first save and sync logic) without duplicating it.
 */
export type PersonalAyahState = Readonly<{
  surahNumber: number | null;
  /** True once the owner's local data has loaded; personal buttons stay disabled until then. */
  ready: boolean;
  bookmarkedAyahs: ReadonlySet<number>;
  noteCounts: Readonly<Record<number, number>>;
}>;

export type PersonalAyahCommand = Readonly<{
  type: "toggle-bookmark" | "open-notes" | "save-progress";
  surahNumber: number;
  ayahNumber: number;
}>;

export const PERSONAL_AYAH_COMMAND_EVENT = "personal-ayah:command";

const EMPTY_STATE: PersonalAyahState = {
  surahNumber: null,
  ready: false,
  bookmarkedAyahs: new Set(),
  noteCounts: {},
};

let state: PersonalAyahState = EMPTY_STATE;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setPersonalAyahState(next: PersonalAyahState) {
  state = next;
  for (const listener of listeners) listener();
}

export function clearPersonalAyahState() {
  setPersonalAyahState(EMPTY_STATE);
}

export function usePersonalAyahState(surahNumber: number): PersonalAyahState {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY_STATE,
  );
  // State published for another surah must never leak onto this page.
  return current.surahNumber === surahNumber ? current : EMPTY_STATE;
}

export function dispatchPersonalAyahCommand(command: PersonalAyahCommand) {
  window.dispatchEvent(new CustomEvent<PersonalAyahCommand>(PERSONAL_AYAH_COMMAND_EVENT, { detail: command }));
}
