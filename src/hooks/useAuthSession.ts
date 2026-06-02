"use client";

import { useSyncExternalStore } from "react";

import {
  AUTH_SESSION_EVENT,
  AUTH_SESSION_STORAGE_KEY,
  readAuthSession,
  type AuthSession,
} from "@/lib/authSession";

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorageChange = (event: StorageEvent) => {
    if (event.key !== null && event.key !== AUTH_SESSION_STORAGE_KEY) {
      return;
    }

    onStoreChange();
  };

  const handleAuthChange = () => onStoreChange();

  window.addEventListener("storage", handleStorageChange);
  window.addEventListener(AUTH_SESSION_EVENT, handleAuthChange);

  return () => {
    window.removeEventListener("storage", handleStorageChange);
    window.removeEventListener(AUTH_SESSION_EVENT, handleAuthChange);
  };
}

export function useAuthSession(): AuthSession | null {
  return useSyncExternalStore(subscribe, readAuthSession, () => null);
}
