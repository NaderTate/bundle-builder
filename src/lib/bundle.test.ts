import { describe, expect, it } from 'vitest'
import catalogData from '../data/catalog.json'
import type { BundleState, Catalog } from '../types'
import {
  activeVariantId,
  createReducer,
  formatMoney,
  formatPrice,
  lineLimits,
  reviewLines,
  savingsPercent,
  selectedCount,
  totals,
} from './bundle'
import { loadSystem, saveSystem, STORAGE_KEY } from './storage'

const catalog = catalogData as Catalog
const reducer = createReducer(catalog)
const product = (id: string) => catalog.products.find((p) => p.id === id)!
const seed = (): BundleState => structuredClone(catalog.seed)

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() {
    return this.data.size
  }
  clear() {
    this.data.clear()
  }
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
}

describe('seeded state matches the design', () => {
  it('totals', () => {
    const t = totals(catalog, reviewLines(catalog, seed()))
    expect(t.total).toBe(187.89)
    expect(t.compareTotal).toBe(238.81)
    expect(t.savings).toBe(50.92)
    expect(t.monthly).toBe(19.19)
  })

  it('review lines and per-line prices', () => {
    const lines = reviewLines(catalog, seed()).map((l) => [l.key, l.qty, l.price, l.compareAt])
    expect(lines).toEqual([
      ['cam-v4:white', 1, 27.98, 35.98],
      ['cam-pan-v3:white', 2, 47.98, 57.98],
      ['cam-unlimited', 1, 9.99, 12.99],
      ['sense-motion', 2, 59.98, undefined],
      ['sense-hub', 1, 0, 29.92],
      ['microsd-256', 2, 41.96, undefined],
    ])
  })

  it('step 1 is open and shows 2 selected', () => {
    const s = seed()
    expect(s.openStep).toBe('cameras')
    expect(selectedCount(s, catalog.steps[0].productIds)).toBe(2)
  })
})

describe('variants', () => {
  it('each variant keeps its own quantity; the card stepper follows the selected variant', () => {
    let s = seed()
    const flood = product('cam-floodlight-v2')
    s = reducer(s, { type: 'selectVariant', productId: flood.id, variantId: 'white' })
    s = reducer(s, { type: 'setQty', key: 'cam-floodlight-v2:white', qty: 2 })
    s = reducer(s, { type: 'selectVariant', productId: flood.id, variantId: 'black' })
    expect(activeVariantId(s, flood)).toBe('black')
    expect(s.quantities['cam-floodlight-v2:black'] ?? 0).toBe(0)
    expect(s.quantities['cam-floodlight-v2:white']).toBe(2)
    const keys = reviewLines(catalog, s).map((l) => l.key)
    expect(keys).toContain('cam-floodlight-v2:white')
    expect(keys).not.toContain('cam-floodlight-v2:black')
  })

  it('"N selected" counts a product once even with several variants', () => {
    let s = seed()
    s = reducer(s, { type: 'setQty', key: 'cam-pan-v3:black', qty: 1 })
    expect(selectedCount(s, catalog.steps[0].productIds)).toBe(2)
    s = reducer(s, { type: 'setQty', key: 'duo-doorbell', qty: 1 })
    expect(selectedCount(s, catalog.steps[0].productIds)).toBe(3)
  })
})

describe('quantity rules', () => {
  it('a line disappears from the review at 0 and totals update', () => {
    let s = seed()
    s = reducer(s, { type: 'setQty', key: 'microsd-256', qty: 0 })
    expect(reviewLines(catalog, s).some((l) => l.key === 'microsd-256')).toBe(false)
    expect(totals(catalog, reviewLines(catalog, s)).total).toBe(145.93)
  })

  it('required hub is locked', () => {
    const s = seed()
    expect(lineLimits(s, product('sense-hub'), 'sense-hub')).toEqual({ canDecrement: false, canIncrement: false })
    expect(reducer(s, { type: 'setQty', key: 'sense-hub', qty: 0 })).toBe(s)
  })

  it('min quantity is per product across variants (Cam v4 needs at least one)', () => {
    let s = seed()
    expect(lineLimits(s, product('cam-v4'), 'cam-v4:white').canDecrement).toBe(false)
    s = reducer(s, { type: 'setQty', key: 'cam-v4:black', qty: 1 })
    expect(lineLimits(s, product('cam-v4'), 'cam-v4:white').canDecrement).toBe(true)
  })

  it('plan is capped at one', () => {
    const s = seed()
    expect(reducer(s, { type: 'setQty', key: 'cam-unlimited', qty: 2 })).toBe(s)
  })

  it('never goes negative', () => {
    const s = reducer(seed(), { type: 'setQty', key: 'duo-doorbell', qty: -1 })
    expect(s.quantities['duo-doorbell']).toBeUndefined()
  })
})

describe('save my system for later', () => {
  it('restores exactly what was saved', () => {
    const storage = new MemoryStorage()
    let s = seed()
    s = reducer(s, { type: 'selectVariant', productId: 'cam-floodlight-v2', variantId: 'black' })
    s = reducer(s, { type: 'setQty', key: 'cam-floodlight-v2:black', qty: 3 })
    s = reducer(s, { type: 'openStep', stepId: 'sensors' })
    saveSystem(s, storage)
    expect(loadSystem(catalog, storage)).toEqual(s)
  })

  it('returns null with nothing saved, and ignores corrupt or unknown data', () => {
    const storage = new MemoryStorage()
    expect(loadSystem(catalog, storage)).toBeNull()
    storage.setItem(STORAGE_KEY, '{not json')
    expect(loadSystem(catalog, storage)).toBeNull()
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { openStep: 'nope', quantities: { 'gone-product': 3, 'cam-v4:purple': 1, 'cam-v4:black': 2 }, activeVariants: {} },
      }),
    )
    const restored = loadSystem(catalog, storage)!
    expect(restored.openStep).toBeNull()
    expect(restored.quantities).toEqual({ 'cam-v4:black': 2, 'sense-hub': 1 })
  })

  it('brings a saved system back within the current catalog rules', () => {
    const storage = new MemoryStorage()
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { openStep: null, quantities: { 'cam-unlimited': 3 }, activeVariants: {} } }),
    )
    // Plan capped at 1, Cam v4 back at its minimum of 1, required hub added.
    expect(loadSystem(catalog, storage)!.quantities).toEqual({ 'cam-unlimited': 1, 'cam-v4:white': 1, 'sense-hub': 1 })
  })

  it('survives storage that throws (blocked cookies, quota)', () => {
    const blocked = new MemoryStorage()
    blocked.getItem = () => {
      throw new DOMException('denied', 'SecurityError')
    }
    blocked.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
    expect(loadSystem(catalog, blocked)).toBeNull()
    expect(saveSystem(seed(), blocked)).toBe(false)
    expect(saveSystem(seed(), new MemoryStorage())).toBe(true)
  })
})

describe('pricing', () => {
  it('savings badge is computed from the prices', () => {
    expect(savingsPercent(product('cam-v4'))).toBe(22)
    expect(savingsPercent(product('cam-pan-v3'))).toBe(17)
    expect(savingsPercent(product('duo-doorbell'))).toBe(0)
  })

  it('a paid shipping price counts in both totals, so savings only reflect item discounts', () => {
    const paid = { ...catalog, shipping: { ...catalog.shipping, price: 5 } }
    const t = totals(paid, reviewLines(paid, seed()))
    expect(t.total).toBe(192.89)
    expect(t.compareTotal).toBe(243.81)
    expect(t.savings).toBe(50.92)
  })

  it('formats money in the catalog currency', () => {
    expect(formatMoney(1234.5, 'USD')).toBe('$1,234.50')
    expect(formatPrice(0, 'USD')).toBe('FREE')
    expect(formatPrice(9.99, 'USD', '/mo')).toBe('$9.99/mo')
  })
})
