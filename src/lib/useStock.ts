import { useEffect, useState } from "react";
import { api } from "./api";
import type { CartLine } from "./cart";

type Info = { active: boolean; stock: number };
const keyOf = (productId: string, size: string) => `${productId}|${size}`;

/** Stock real de lo que hay en el carrito: avisa si algo se agotó o se deshabilitó antes de pagar. */
export function useStock(lines: CartLine[]) {
  const [stock, setStock] = useState<Record<string, Info> | null>(null);
  const sig = [...new Set(lines.map((l) => keyOf(l.productId, l.size)))].sort().join(",");
  useEffect(() => {
    if (!sig) return;
    let alive = true;
    const items = sig.split(",").map((k) => ({ productId: k.split("|")[0], size: k.split("|")[1] }));
    api<{ items: (Info & { productId: string; size: string })[] }>("/api/v1/cart/check", { body: { items } })
      .then((d) => alive && setStock(Object.fromEntries(d.items.map((x) => [keyOf(x.productId, x.size), { active: x.active, stock: x.stock }]))))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sig]);

  // varias líneas pueden ser la misma talla (camisetas con nombres distintos): comparten el stock
  const used: Record<string, number> = {};
  for (const l of lines) used[keyOf(l.productId, l.size)] = (used[keyOf(l.productId, l.size)] ?? 0) + l.qty;

  function problem(l: CartLine): string | null {
    const s = stock?.[keyOf(l.productId, l.size)];
    if (!s) return null;
    if (!s.active) return "Ya no está disponible. Quítalo para pagar.";
    if (s.stock === 0) return `Se agotó la talla ${l.size}. Quítalo para pagar.`;
    if (used[keyOf(l.productId, l.size)] > s.stock) return `Solo quedan ${s.stock} en talla ${l.size}.`;
    return null;
  }
  function canAdd(l: CartLine) {
    const s = stock?.[keyOf(l.productId, l.size)];
    return l.qty < 10 && (!s || used[keyOf(l.productId, l.size)] < s.stock);
  }
  return { problem, canAdd, blocked: lines.some((l) => problem(l) !== null) };
}
