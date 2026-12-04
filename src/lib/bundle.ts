import type { BundleState, Catalog, Product } from '../types'

export const lineKey = (productId: string, variantId?: string) =>
  variantId ? `${productId}:${variantId}` : productId

export const parseLineKey = (key: string) => {
  const [productId, variantId] = key.split(':')
  return { productId, variantId: variantId || undefined }
}

/** The variant the card's stepper is bound to. */
export const activeVariantId = (state: BundleState, product: Product) =>
  product.variants?.length ? (state.activeVariants[product.id] ?? product.variants[0].id) : undefined

export const productTotalQty = (state: BundleState, productId: string) =>
  Object.entries(state.quantities).reduce(
    (sum, [key, qty]) => (parseLineKey(key).productId === productId ? sum + qty : sum),
    0,
  )

export interface StepperLimits {
  canDecrement: boolean
  canIncrement: boolean
}

/** Limits for one line, given the product's min/max across all of its variants. */
export function lineLimits(state: BundleState, product: Product, key: string): StepperLimits {
  if (product.required) return { canDecrement: false, canIncrement: false }
  const qty = state.quantities[key] ?? 0
  const total = productTotalQty(state, product.id)
  return {
    canDecrement: qty > 0 && total > (product.minQty ?? 0),
    canIncrement: product.maxQty === undefined || total < product.maxQty,
  }
}

export type Action =
  | { type: 'setQty'; key: string; qty: number }
  | { type: 'selectVariant'; productId: string; variantId: string }
  | { type: 'toggleStep'; stepId: string }
  | { type: 'openStep'; stepId: string | null }
  | { type: 'replace'; state: BundleState }

export function createReducer(catalog: Catalog) {
  const products = new Map(catalog.products.map((p) => [p.id, p]))

  return function reducer(state: BundleState, action: Action): BundleState {
    switch (action.type) {
      case 'setQty': {
        const product = products.get(parseLineKey(action.key).productId)
        if (!product) return state
        const current = state.quantities[action.key] ?? 0
        const next = Math.max(0, Math.floor(action.qty))
        const limits = lineLimits(state, product, action.key)
        if (next < current && !limits.canDecrement) return state
        if (next > current && !limits.canIncrement) return state
        const quantities = { ...state.quantities }
        if (next === 0) delete quantities[action.key]
        else quantities[action.key] = next
        return { ...state, quantities }
      }
      case 'selectVariant':
        return { ...state, activeVariants: { ...state.activeVariants, [action.productId]: action.variantId } }
      case 'toggleStep':
        return { ...state, openStep: state.openStep === action.stepId ? null : action.stepId }
      case 'openStep':
        return { ...state, openStep: action.stepId }
      case 'replace':
        return action.state
    }
  }
}

/** Distinct products with quantity > 0 in a step (variants of one product count once). */
export const selectedCount = (state: BundleState, productIds: string[]) =>
  productIds.filter((id) => productTotalQty(state, id) > 0).length

export interface ReviewLine {
  key: string
  product: Product
  variantLabel?: string
  qty: number
  price: number
  compareAt?: number
}

export function reviewLines(catalog: Catalog, state: BundleState): ReviewLine[] {
  const products = new Map(catalog.products.map((p) => [p.id, p]))
  const lines: ReviewLine[] = []
  for (const [key, qty] of Object.entries(state.quantities)) {
    if (qty <= 0) continue
    const { productId, variantId } = parseLineKey(key)
    const product = products.get(productId)
    if (!product) continue
    const variant = product.variants?.find((v) => v.id === variantId)
    lines.push({
      key,
      product,
      variantLabel: variant?.label,
      qty,
      price: product.price * qty,
      compareAt: product.compareAt !== undefined ? product.compareAt * qty : undefined,
    })
  }
  // Stable order: catalog order, then variant order.
  const order = (l: ReviewLine) => {
    const p = catalog.products.indexOf(l.product)
    const v = l.product.variants?.findIndex((x) => x.label === l.variantLabel) ?? 0
    return p * 100 + v
  }
  return lines.sort((a, b) => order(a) - order(b))
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function totals(catalog: Catalog, lines: ReviewLine[]) {
  const total = round2(lines.reduce((s, l) => s + l.price, 0) + catalog.shipping.price)
  // Pre-discount total: compare-at prices of the items (shipping is shown as its own struck line).
  const compareTotal = round2(lines.reduce((s, l) => s + (l.compareAt ?? l.price), 0))
  return {
    total,
    compareTotal,
    savings: round2(Math.max(0, compareTotal - total)),
    monthly: round2(total * catalog.financing.monthlyFactor),
  }
}

export const formatMoney = (n: number) => `$${n.toFixed(2)}`
