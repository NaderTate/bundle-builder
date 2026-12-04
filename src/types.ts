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
  badge?: string
  price: number
  compareAt?: number
  priceSuffix?: string
  /** Split name for branded plan titles, e.g. "Cam" + "Unlimited". */
  brandPrefix?: string
  brandName?: string
  variants?: Variant[]
  /** Minimum total quantity across all variants (default 0). */
  minQty?: number
  /** Maximum total quantity across all variants (default unlimited). */
  maxQty?: number
  /** Required items are locked at their quantity (both steppers disabled). */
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
}

export interface Catalog {
  steps: Step[]
  categories: Category[]
  products: Product[]
  shipping: { label: string; icon: string; price: number; compareAt?: number }
  financing: { label: string; monthlyFactor: number }
  guaranteeBadge: string
  seed: BundleState
}

/** Quantities are keyed per line: "productId:variantId", or "productId" for products without variants. */
export interface BundleState {
  openStep: string | null
  quantities: Record<string, number>
  activeVariants: Record<string, string>
}
