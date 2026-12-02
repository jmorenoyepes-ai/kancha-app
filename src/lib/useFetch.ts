import { useCallback, useEffect, useEffectEvent, useState } from "react";

/**
 * Carga datos de la API cuando cambia `key`. El estado solo se actualiza cuando llega la respuesta
 * (nunca de forma síncrona en el efecto) y las respuestas viejas se descartan.
 * `loading` es true mientras los datos mostrados no corresponden a la `key` actual.
 */
export function useFetch<T>(key: string, fn: () => Promise<T>) {
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null });
  const run = useEffectEvent(fn);

  useEffect(() => {
    let alive = true;
    run().then(
      (data) => alive && setState({ key, data }),
      (e: Error) => alive && setState((s) => ({ ...s, key, error: e.message })),
    );
    return () => {
      alive = false;
    };
  }, [key]);

  /** recarga manual (reintentar, deslizar para refrescar): se puede esperar con await */
  const reload = useCallback(async () => {
    try {
      const data = await fn();
      setState({ key, data });
    } catch (e) {
      setState((s) => ({ ...s, key, error: (e as Error).message }));
    }
  }, [key, fn]);

  const fresh = state.key === key;
  return { data: state.data, error: fresh ? state.error : undefined, loading: !fresh, reload };
}
