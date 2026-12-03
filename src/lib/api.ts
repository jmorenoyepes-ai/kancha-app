import Constants from "expo-constants";

// La app consume la misma API de la web (src/app/api/v1 en Sport-web)
export const API_BASE: string = (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ?? "https://kancha-iota.vercel.app";

export type Size = { size: string; sku: string; inStock: boolean };
export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  sport: string;
  line: string;
  price: number;
  compareAt: number | null;
  color: { name: string; hex: string } | null;
  isNew: boolean;
  featured: boolean;
  image: string;
  url: string;
  sizes: Size[];
};
export type Review = { rating: number; title: string; body: string; author: string; date: string };
export type ProductDetail = Product & {
  description: string;
  features: string[];
  colorways: { slug: string; colorName: string | null; colorHex: string | null }[];
  reviews: Review[];
};
export type Category = { id: string; label: string; sport: string };
export type Game = { id: "penaltis" | "portero" | "tanda"; title: string; goal: number; percent: number; minMsPerUnit: number; unit: string; leaderboard: { alias: string; score: number }[] };
export type Coupon = { code: string; percent: number | null; amount: number | null; source: string | null; expiresAt: string | null };
export type Order = { number: string; total: number; status: string; createdAt: string };
export type Me = { id: string; name: string; email: string; city: string | null; coupons: Coupon[]; orders: Order[] };

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

let authToken: string | null = null;
export const setApiToken = (t: string | null) => {
  authToken = t;
};
/** Token de la sesión actual (para abrir los juegos 3D de la web con la misma cuenta) */
export const getApiToken = () => authToken;

/** Petición a la web: nunca lanza errores crudos de red, siempre un mensaje legible */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? (init?.body ? "POST" : "GET"),
      headers: { "content-type": "application/json", ...(authToken ? { authorization: `Bearer ${authToken}` } : {}) },
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError("Sin conexión. Revisa tu internet e inténtalo de nuevo.", 0);
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError((data as { error?: string }).error ?? "Algo salió mal. Inténtalo de nuevo.", r.status);
  return data as T;
}

export const getProducts = (q: { category?: string; q?: string; featured?: boolean; limit?: number; offset?: number } = {}) => {
  const p = new URLSearchParams();
  if (q.category) p.set("category", q.category);
  if (q.q) p.set("q", q.q);
  if (q.featured) p.set("featured", "1");
  p.set("limit", String(q.limit ?? 20));
  p.set("offset", String(q.offset ?? 0));
  return api<{ total: number; items: Product[] }>(`/api/v1/products?${p}`);
};
export const getProduct = (slug: string) => api<ProductDetail>(`/api/v1/products/${encodeURIComponent(slug)}`);
export const getCategories = () => api<{ categories: Category[] }>(`/api/v1/categories`);
export const getGames = () => api<{ games: Game[] }>(`/api/v1/games`);

// ---- compra ----
export type JerseyDesign = {
  base: string;
  secondary: string;
  accent: string;
  pattern: "solid" | "stripes" | "hoops" | "sash" | "halves" | "pinstripe" | "chevron" | "fade";
  collar: "v" | "round" | "polo";
  sleeves: "short" | "long";
  numberStyle: "modern" | "classic" | "outline";
  retro: boolean;
  name: string;
  number: string;
};
export type CheckoutItem = { productId: string; size: string; qty: number; custom?: { name?: string; number?: string; design?: JerseyDesign } };
export type Customer = { email: string; name: string; phone: string; document: string; address: string; city: string; department: string; notes?: string };
export type Payment =
  | { method: "cod" }
  | { method: "nequi"; phone: string }
  | { method: "pse"; bank: string; personType: "natural" | "juridica" }
  | { method: "card"; number: string; holder: string; exp: string; cvc: string; installments: number };

export const checkCoupon = (code: string, subtotal: number) => api<{ ok: true; code: string; discount: number; label: string }>("/api/coupon", { body: { code, subtotal } });
export const checkout = (body: { items: CheckoutItem[]; customer: Customer; payment: Payment; coupon?: string }) =>
  api<{ ok: true; number: string; id: string; stickers: string[] }>("/api/checkout", { body });
