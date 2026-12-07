// Typed access to the FastAPI backend.
// Server Components call the backend directly; the browser goes through the
// /api/* rewrite in next.config.ts.

export const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SHOP_PHONE = "021-00000000";

export type CheckStatus = "ok" | "warn" | "fail";

export interface TestCheck {
  name: string;
  status: CheckStatus;
  note: string;
}

export type UsageKey = "office" | "student" | "programming" | "design" | "cad" | "gaming";

export interface Laptop {
  id: number;
  slug: string;
  serial: string;
  brand: string;
  model: string;
  cpu: string;
  cpu_tier: number;
  cpu_gen: number;
  cpu_cores: number;
  ram_gb: number;
  ram_max_gb: number;
  storage_gb: number;
  storage_type: string;
  gpu: string;
  gpu_dedicated: boolean;
  screen_inch: number;
  screen_res: string;
  touch: boolean;
  backlit: boolean;
  weight_kg: number;
  grade: "A" | "B" | "C";
  grade_notes: string;
  battery_health: number;
  battery_cycles: number;
  test_report: TestCheck[];
  description: string;
  price: number;
  new_price: number;
  warranty_months: number;
  color: string;
  featured: boolean;
  published: boolean;
  status: "available" | "reserved" | "sold";
  reserved_until: string | null;
  arrived_at: string;
  images: string[];
  scores: Record<UsageKey, number>;
  score_labels: Record<UsageKey, string>;
  saving_percent: number;
  match?: number;
  reasons?: string[];
}

export interface Accessory {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  old_price: number;
  stock: number;
  compatible: string[];
  icon: string;
  image: string;
  upgrade_kind: "" | "ram" | "ssd";
  published: boolean;
}

export interface LaptopDetail {
  laptop: Laptop;
  upgrades: { ram: Accessory[]; ssd: Accessory[] };
  accessories: Accessory[];
  similar: Laptop[];
}

export interface Stats {
  laptops_available: number;
  min_price: number;
  avg_battery: number;
  brands: string[];
  accessory_categories: string[];
  checks: number;
}

export interface ShippingMethod {
  label: string;
  cost: number;
  eta: string;
}

export interface ShopInfo {
  shipping_methods: Record<string, ShippingMethod>;
  payment_methods: Record<string, string>;
  free_shipping_over: number;
  card_to_card: { number: string; owner: string; bank: string };
}

export interface QuoteLine {
  kind: "laptop" | "accessory";
  slug: string;
  title: string;
  subtitle: string;
  unit_price: number;
  qty: number;
  line_total: number;
  available: boolean;
  stock?: number;
  upgrades?: { slug: string; title: string; unit_price: number; line_total: number }[];
}

export interface Quote {
  lines: QuoteLine[];
  problems: string[];
  subtotal: number;
  bundle_discount: number;
  coupon_code: string;
  coupon_discount: number;
  coupon_message: string;
  shipping_method: string;
  shipping_cost: number;
  free_shipping_over: number;
  total: number;
  ok: boolean;
}

export interface OrderItem {
  kind: string;
  ref_slug: string;
  title: string;
  unit_price: number;
  qty: number;
  line_total: number;
}

export interface Order {
  code: string;
  status: string;
  status_label: string;
  customer_name: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postal_code: string;
  note: string;
  shipping_method: string;
  shipping_label: string;
  shipping_cost: number;
  payment_method: string;
  payment_label: string;
  payment_ref: string;
  subtotal: number;
  bundle_discount: number;
  coupon_code: string;
  coupon_discount: number;
  total: number;
  tracking_code: string;
  admin_note: string;
  paid_at: string | null;
  created_at: string;
  items: OrderItem[];
  events: { status: string; note: string; created_at: string }[];
  card_to_card?: { number: string; owner: string; bank: string };
}

export const USAGE_LABELS: Record<UsageKey, string> = {
  office: "وب‌گردی و آفیس",
  student: "دانشجویی و کلاس آنلاین",
  programming: "برنامه‌نویسی",
  design: "فتوشاپ و طراحی",
  cad: "اتوکد و سه‌بعدی",
  gaming: "بازی سبک",
};

async function getJSON<T>(path: string): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`);
  } catch (error) {
    // Only translate real network failures (backend down). Anything else -
    // e.g. Next.js aborting fetches at the end of a prerender - must
    // propagate unchanged so the framework can handle it.
    if (error instanceof TypeError) {
      throw new Error("ارتباط با سرور برقرار نشد. مطمئن شوید بک‌اند (FastAPI) روشن است.");
    }
    throw error;
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`خطای سرور (${response.status})`);
  return (await response.json()) as T;
}

function query(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const getStats = () => getJSON<Stats>("/api/stats");
export const getShopInfo = () => getJSON<ShopInfo>("/api/shop-info");
export const getLaptops = (params: Record<string, string | undefined> = {}) =>
  getJSON<Laptop[]>(`/api/laptops${query(params)}`);
export const getLaptop = (slug: string) => getJSON<LaptopDetail>(`/api/laptops/${encodeURIComponent(slug)}`);
export const getAccessories = (params: Record<string, string | undefined> = {}) =>
  getJSON<Accessory[]>(`/api/accessories${query(params)}`);
export const getAccessory = (slug: string) =>
  getJSON<{ accessory: Accessory; related: Accessory[] }>(`/api/accessories/${encodeURIComponent(slug)}`);
export const searchAll = (q: string) =>
  getJSON<{ laptops: Laptop[]; accessories: Accessory[] }>(`/api/search${query({ q })}`);

/** Browser-side helper: POST JSON to our /api proxy and surface FastAPI's error message. */
export async function postJSON<T>(path: string, body: unknown, method = "POST"): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail;
    throw new Error(typeof detail === "string" ? detail : "اطلاعات واردشده را بررسی کنید.");
  }
  return data as T;
}
