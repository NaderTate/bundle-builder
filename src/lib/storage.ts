import type { BundleState, Catalog } from '../types'
import { parseLineKey } from './bundle'

export const STORAGE_KEY = 'bundle-builder:saved-system'
const VERSION = 1

interface SavedSystem {
  version: number
  savedAt: string
  state: BundleState
}

export function saveSystem(state: BundleState, storage: Storage = localStorage) {
  const payload: SavedSystem = { version: VERSION, savedAt: new Date().toISOString(), state }
  storage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

/** Returns the saved system, cleaned against the current catalog, or null if none/invalid. */
export function loadSystem(catalog: Catalog, storage: Storage = localStorage): BundleState | null {
  let parsed: SavedSystem
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return null
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (parsed?.version !== VERSION || typeof parsed.state !== 'object' || !parsed.state) return null

  const products = new Map(catalog.products.map((p) => [p.id, p]))
  const quantities: Record<string, number> = {}
  for (const [key, qty] of Object.entries(parsed.state.quantities ?? {})) {
    const { productId, variantId } = parseLineKey(key)
    const product = products.get(productId)
    if (!product || typeof qty !== 'number' || !(qty > 0)) continue
    const hasVariants = Boolean(product.variants?.length)
    if (hasVariants !== Boolean(variantId)) continue
    if (variantId && !product.variants!.some((v) => v.id === variantId)) continue
    quantities[key] = Math.floor(qty)
  }

  const activeVariants: Record<string, string> = { ...catalog.seed.activeVariants }
  for (const [productId, variantId] of Object.entries(parsed.state.activeVariants ?? {})) {
    if (products.get(productId)?.variants?.some((v) => v.id === variantId)) activeVariants[productId] = variantId
  }

  // Required items always stay in the system at their seeded quantity.
  for (const p of catalog.products) {
    if (p.required && catalog.seed.quantities[p.id]) quantities[p.id] = catalog.seed.quantities[p.id]
  }

  const openStep = catalog.steps.some((s) => s.id === parsed.state.openStep) ? parsed.state.openStep : null
  return { openStep, quantities, activeVariants }
}
