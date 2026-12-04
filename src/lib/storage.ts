import type { BundleState, Catalog } from '../types'
import { enforceRules, parseLineKey, productsById } from './bundle'

export const STORAGE_KEY = 'bundle-builder:saved-system'
const VERSION = 1

interface SavedSystem {
  version: number
  savedAt: string
  state: BundleState
}

/** Returns false when storage is unavailable (blocked cookies, private mode) or full. */
export function saveSystem(state: BundleState, storage?: Storage): boolean {
  const payload: SavedSystem = { version: VERSION, savedAt: new Date().toISOString(), state }
  try {
    const store = storage ?? window.localStorage
    store.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/** The saved system, checked against the current catalog, or null when there is none or it can't be read. */
export function loadSystem(catalog: Catalog, storage?: Storage): BundleState | null {
  let saved: SavedSystem
  try {
    const raw = (storage ?? window.localStorage).getItem(STORAGE_KEY)
    if (!raw) return null
    saved = JSON.parse(raw)
  } catch {
    return null
  }
  if (saved?.version !== VERSION || typeof saved.state !== 'object' || !saved.state) return null

  const products = productsById(catalog)
  const quantities: Record<string, number> = {}
  for (const [key, qty] of Object.entries(saved.state.quantities ?? {})) {
    const { productId, variantId } = parseLineKey(key)
    const product = products.get(productId)
    if (!product || typeof qty !== 'number' || !(qty > 0)) continue
    const variants = product.variants ?? []
    const validLine = variantId ? variants.some((v) => v.id === variantId) : variants.length === 0
    if (validLine) quantities[key] = Math.floor(qty)
  }

  const activeVariants = { ...catalog.seed.activeVariants }
  for (const [productId, variantId] of Object.entries(saved.state.activeVariants ?? {})) {
    if (products.get(productId)?.variants?.some((v) => v.id === variantId)) activeVariants[productId] = variantId
  }

  const openStep = catalog.steps.some((s) => s.id === saved.state.openStep) ? saved.state.openStep : null
  return enforceRules(catalog, { openStep, quantities, activeVariants })
}
