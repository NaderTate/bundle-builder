import type { BundleState, Catalog, Product } from '../types'

export const lineKey = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId)

export const parseLineKey = (key: string) => {
  const [productId, variantId] = key.split(':')
  return { productId, variantId: variantId || undefined }
}

const productMaps = new WeakMap<Catalog, Map<string, Product>>()

export function productsById(catalog: Catalog) {
  let map = productMaps.get(catalog)
  if (!map) {
    map = new Map(catalog.products.map((p) => [p.id, p]))
    productMaps.set(catalog, map)
  }
  return map
}

/** The variant the card's stepper is bound to. */
export const activeVariantId = (state: BundleState, product: Product) =>
  product.variants?.length ? (state.activeVariants[product.id] ?? product.variants[0].id) : undefined

export const productTotalQty = (state: BundleState, productId: string) =>
  Object.entries(state.quantities).reduce((sum, [key, qty]) => (parseLineKey(key).productId === productId ? sum + qty : sum), 0)

export interface StepperLimits {
  canDecrement: boolean
  canIncrement: boolean
}

/** Limits for one line. minQty and maxQty apply to the product's total across all of its variants. */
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

export function createReducer(catalog: Catalog) {
  return function reducer(state: BundleState, action: Action): BundleState {
    switch (action.type) {
      case 'setQty': {
        const product = productsById(catalog).get(parseLineKey(action.key).productId)
        if (!product) return state
        const current = state.quantities[action.key] ?? 0
        const next = Math.max(0, Math.floor(action.qty))
        const limits = lineLimits(state, product, action.key)
        if ((next < current && !limits.canDecrement) || (next > current && !limits.canIncrement)) return state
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
    }
  }
}

/**
 * Brings quantities back within the catalog's rules: required products present, totals within
 * minQty/maxQty. Used when restoring a saved system, which may predate a catalog change.
 */
export function enforceRules(catalog: Catalog, state: BundleState): BundleState {
  const quantities = { ...state.quantities }
  for (const product of catalog.products) {
    const keys = Object.keys(quantities).filter((k) => parseLineKey(k).productId === product.id)
    const total = keys.reduce((s, k) => s + quantities[k], 0)
    const min = Math.max(product.minQty ?? 0, product.required ? 1 : 0)
    const max = product.maxQty ?? Infinity

    if (total < min) {
      const key = lineKey(product.id, activeVariantId(state, product))
      quantities[key] = (quantities[key] ?? 0) + (min - total)
    } else if (total > max) {
      let excess = total - max
      for (const key of keys.reverse()) {
        const cut = Math.min(excess, quantities[key])
        quantities[key] -= cut
        excess -= cut
        if (quantities[key] === 0) delete quantities[key]
      }
    }
  }
  return { ...state, quantities }
}

/** Distinct products with quantity > 0 in a step (variants of one product count once). */
export const selectedCount = (state: BundleState, productIds: string[]) =>
  productIds.filter((id) => productTotalQty(state, id) > 0).length

export interface ReviewLine {
  key: string
  product: Product
  variantId?: string
  variantLabel?: string
  qty: number
  price: number
  compareAt?: number
}

export function reviewLines(catalog: Catalog, state: BundleState): ReviewLine[] {
  const lines: ReviewLine[] = []
  for (const [key, qty] of Object.entries(state.quantities)) {
    const { productId, variantId } = parseLineKey(key)
    const product = productsById(catalog).get(productId)
    if (!product || qty <= 0) continue
    lines.push({
      key,
      product,
      variantId,
      variantLabel: product.variants?.find((v) => v.id === variantId)?.label,
      qty,
      price: product.price * qty,
      compareAt: product.compareAt === undefined ? undefined : product.compareAt * qty,
    })
  }
  // Catalog order, then variant order, so lines never reshuffle as quantities change.
  const rank = (l: ReviewLine) => [catalog.products.indexOf(l.product), l.product.variants?.findIndex((v) => v.id === l.variantId) ?? 0]
  return lines.sort((a, b) => {
    const [pa, va] = rank(a)
    const [pb, vb] = rank(b)
    return pa - pb || va - vb
  })
}

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Both totals include shipping at its current price. The shipping discount is shown on its own
 * struck-through row, so it is not counted again in the pre-discount total or the savings.
 */
export function totals(catalog: Catalog, lines: ReviewLine[]) {
  const shipping = catalog.shipping.price
  const total = round2(lines.reduce((s, l) => s + l.price, shipping))
  const compareTotal = round2(lines.reduce((s, l) => s + (l.compareAt ?? l.price), shipping))
  return {
    total,
    compareTotal,
    savings: round2(Math.max(0, compareTotal - total)),
    monthly: round2(total * catalog.financing.monthlyFactor),
  }
}

export const savingsPercent = (product: Product) =>
  product.compareAt && product.compareAt > product.price ? Math.round((1 - product.price / product.compareAt) * 100) : 0

const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(amount: number, currency: string) {
  let f = formatters.get(currency)
  if (!f) {
    f = new Intl.NumberFormat('en-US', { style: 'currency', currency })
    formatters.set(currency, f)
  }
  return f.format(amount)
}

/** Item price as shown on cards and review lines: "FREE" at zero, with an optional suffix like "/mo". */
export const formatPrice = (amount: number, currency: string, suffix = '') =>
  amount === 0 ? 'FREE' : formatMoney(amount, currency) + suffix
