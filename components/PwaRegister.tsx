"use client";

import { BASE_PATH } from "@/lib/utils";
import { useEffect } from "react";

/** Registra o service worker para o app funcionar offline e poder ser instalado no celular. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(`${BASE_PATH}/sw.js`).catch(() => undefined);
  }, []);
  return null;
}
