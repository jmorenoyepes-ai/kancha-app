import { useCallback, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { GameId } from "@/lib/games";

export type FinishResult = { coupon?: { code: string; percent: number }; sticker?: string; reason?: string; error?: string };

/**
 * Mismo flujo que la web: al empezar el servidor firma un token de partida y al terminar valida
 * el puntaje contra el tiempo jugado. Si hay sesión iniciada, el cupón queda en la cuenta.
 */
export function useGameSession(game: GameId) {
  const token = useRef<string | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [sending, setSending] = useState(false);

  const start = useCallback(async () => {
    setResult(null);
    try {
      token.current = (await api<{ token: string }>("/api/games", { body: { action: "start", game } })).token;
    } catch {
      token.current = null; // sin red se puede jugar igual, solo que no hay cupón
    }
  }, [game]);

  const finish = useCallback(async (score: number) => {
    const t = token.current;
    token.current = null;
    if (!t) {
      const r: FinishResult = { error: "Sin conexión: la partida no se pudo registrar." };
      setResult(r);
      return r;
    }
    setSending(true);
    let r: FinishResult;
    try {
      r = await api<FinishResult>("/api/games", { body: { action: "finish", token: t, score } });
    } catch (e) {
      r = { error: (e as Error).message };
    }
    setSending(false);
    setResult(r);
    return r;
  }, []);

  return { start, finish, result, sending };
}
