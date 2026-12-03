"use client";

import { useEffect, useState } from "react";

/** Estado persistido no localStorage, seguro para a renderização estática (hidrata após montar). */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      // dado corrompido: mantém o inicial
    }
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // armazenamento cheio ou bloqueado
    }
  }, [key, value, ready]);

  return [value, setValue, ready] as const;
}
