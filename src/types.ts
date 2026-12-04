export interface Variant {
  id: string
  label: string
  swatch: string
}

export interface Product {
  id: string
  name: string
  category: string
  description: string
  learnMoreUrl: string
  image: string
  price: number
  compareAt?: number
  /** Shows a "Save N%" badge computed from price and compareAt. */
  savingsBadge?: boolean
  priceSuffix?: string
  /** Two-tone plan title, e.g. "Cam" + "Unlimited". */
  brandPrefix?: string
  brandName?: string
  variants?: Variant[]
  /** Minimum total quantity across all variants (default 0). */
  minQty?: number
  /** Maximum total quantity across all variants (default unlimited). */
  maxQty?: number
  /** Always in the system and locked at its quantity. */
  required?: boolean
}

export interface Step {
  id: string
  title: string
  icon: string
  productIds: string[]
}

export interface Category {
  id: string
  label: string
  /** "plan" renders the category as a single branded row instead of product lines. */
  layout?: 'lines' | 'plan'
  /** Vertical space between lines in px (default 8). */
  lineGap?: number
  /** Pads thumbnails for small product shots. */
  insetThumbnails?: boolean
}

export interface Catalog {
  currency: string
  steps: Step[]
  categories: Category[]
  products: Product[]
  shipping: { label: string; icon: string; price: number; compareAt?: number }
  financing: { label: string; monthlyFactor: number }
  guarantee: { badge: string; badgeAlt: string; title: string; body: string }
  copy: { pageTitle: string; reviewTitle: string; reviewSubtitle: string }
  seed: BundleState
}

/** Quantities are keyed per line: "productId:variantId", or "productId" for products without variants. */
export interface BundleState {
  openStep: string | null
  quantities: Record<string, number>
  activeVariants: Record<string, string>
}
