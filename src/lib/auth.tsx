import { tokenStore } from "@/lib/tokenStore";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setApiToken, type Me } from "./api";

const KEY = "kancha_token";
type AuthState = {
  ready: boolean;
  me: Me | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};
const Ctx = createContext<AuthState | null>(null);

// La sesión es el mismo JWT de la web, guardado cifrado en el celular (Keystore / Keychain)
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: Me }>("/api/v1/me");
      setMe(r.user);
    } catch (e) {
      // token vencido o inválido: se cierra la sesión
      if ((e as { status?: number }).status === 401) {
        await tokenStore.remove(KEY);
        setApiToken(null);
        setMe(null);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      const t = await tokenStore.get(KEY);
      if (t) {
        setApiToken(t);
        await refresh();
      }
      setReady(true);
    })();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const r = await api<{ token: string }>("/api/v1/auth/token", { body: { email, password } });
      await tokenStore.set(KEY, r.token);
      setApiToken(r.token);
      await refresh();
    },
    [refresh],
  );

  // crea la cuenta (la misma de la web) sin salir de la app y deja la sesión abierta
  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const r = await api<{ token: string }>("/api/v1/auth/register", { body: { name, email, password } });
      await tokenStore.set(KEY, r.token);
      setApiToken(r.token);
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await tokenStore.remove(KEY);
    setApiToken(null);
    setMe(null);
  }, []);

  return <Ctx.Provider value={{ ready, me, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fuera de AuthProvider");
  return c;
}
