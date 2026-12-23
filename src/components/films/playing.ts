"use client";

import { useSyncExternalStore } from "react";

/** Which player on the page is running: starting one stops the other. */
let current: string | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function setPlaying(player: string | null) {
  current = player;
  for (const listener of listeners) listener();
}

export const useIsPlaying = (player: string) =>
  useSyncExternalStore(
    subscribe,
    () => current === player,
    () => false,
  );

/** Leaves the store as it was found when a player goes away. */
export function stopPlaying(player: string) {
  if (current === player) setPlaying(null);
}
