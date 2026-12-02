import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type { CheckoutItem, JerseyDesign } from "@/lib/api";

/** Línea del carrito: lo que se muestra y lo que se manda a /api/checkout */
export type CartLine = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  color: string;
  size: string;
  qty: number;
  price: number; // precio unitario ya con personalización
  custom?: { name?: string; number?: string; design?: JerseyDesign };
};

type State = { lines: CartLine[]; ready: boolean };
type Action =
  | { t: "load"; lines: CartLine[] }
  | { t: "add"; line: Omit<CartLine, "key" | "qty">; qty?: number }
  | { t: "qty"; key: string; qty: number }
  | { t: "remove"; key: string }
  | { t: "clear" };

const STORE = "kancha_cart";
export const FREE_SHIPPING_FROM = 250000; // igual que la web
export const SHIPPING_FEE = 14900;
export const shippingFor = (subtotal: number) => (subtotal >= FREE_SHIPPING_FROM || subtotal === 0 ? 0 : SHIPPING_FEE);

const keyOf = (l: Omit<CartLine, "key" | "qty">) => `${l.productId}|${l.size}|${JSON.stringify(l.custom ?? null)}`;

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case "load":
      return { lines: a.lines, ready: true };
    case "add": {
      const key = keyOf(a.line);
      const found = s.lines.find((l) => l.key === key);
      const lines = found ? s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(10, l.qty + (a.qty ?? 1)) } : l)) : [...s.lines, { ...a.line, key, qty: a.qty ?? 1 }];
      return { ...s, lines };
    }
    case "qty":
      return { ...s, lines: s.lines.map((l) => (l.key === a.key ? { ...l, qty: Math.max(1, Math.min(10, a.qty)) } : l)) };
    case "remove":
      return { ...s, lines: s.lines.filter((l) => l.key !== a.key) };
    case "clear":
      return { ...s, lines: [] };
  }
}

type Cart = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (line: Omit<CartLine, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  toCheckout: () => CheckoutItem[];
};

const Ctx = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [s, dispatch] = useReducer(reducer, { lines: [], ready: false });
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORE)
      .then((raw) => dispatch({ t: "load", lines: raw ? (JSON.parse(raw) as CartLine[]) : [] }))
      .catch(() => dispatch({ t: "load", lines: [] }));
  }, []);
  // se guarda solo después de cargar, para no pisar el carrito guardado con uno vacío
  useEffect(() => {
    if (!s.ready) return;
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    AsyncStorage.setItem(STORE, JSON.stringify(s.lines)).catch(() => {});
  }, [s.lines, s.ready]);

  const value = useMemo<Cart>(
    () => ({
      lines: s.lines,
      count: s.lines.reduce((a, l) => a + l.qty, 0),
      subtotal: s.lines.reduce((a, l) => a + l.qty * l.price, 0),
      add: (line, qty) => dispatch({ t: "add", line, qty }),
      setQty: (key, qty) => dispatch({ t: "qty", key, qty }),
      remove: (key) => dispatch({ t: "remove", key }),
      clear: () => dispatch({ t: "clear" }),
      toCheckout: () => s.lines.map((l) => ({ productId: l.productId, size: l.size, qty: l.qty, ...(l.custom ? { custom: l.custom } : {}) })),
    }),
    [s.lines],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart va dentro de CartProvider");
  return c;
}
