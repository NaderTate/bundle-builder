import { useMemo, useReducer } from 'react'
import catalogData from './data/catalog.json'
import type { Catalog } from './types'
import { activeVariantId, createReducer, lineKey, lineLimits, productTotalQty, selectedCount } from './lib/bundle'
import { loadSystem, saveSystem } from './lib/storage'
import { StepSection } from './components/StepSection'
import { ProductCard } from './components/ProductCard'
import { ReviewPanel } from './components/ReviewPanel'

const catalog = catalogData as Catalog
const productsById = new Map(catalog.products.map((p) => [p.id, p]))

export default function App() {
  const reducer = useMemo(() => createReducer(catalog), [])
  const [state, dispatch] = useReducer(reducer, undefined, () => loadSystem(catalog) ?? catalog.seed)

  const goTo = (stepId: string | null, scrollTargetId: string) => {
    dispatch({ type: 'openStep', stepId })
    requestAnimationFrame(() => {
      const el = document.getElementById(scrollTargetId)
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  return (
    <main className="mx-auto w-full max-w-[1196px] px-0 pt-[31px] pb-16 sm:px-6 sm:pt-[49px] xl:box-content xl:px-6">
      <h1 className="m-0 mb-5 px-5 text-center text-[35px] leading-none font-bold text-ink sm:hidden">Let’s get started!</h1>
      <div className="flex flex-col gap-7 xl:flex-row xl:items-start xl:gap-[29px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[13px]" data-figma="builder">
          {catalog.steps.map((step, index) => {
            const next = catalog.steps[index + 1]
            return (
              <div key={step.id} id={`step-${step.id}`} className="scroll-mt-4">
                <StepSection
                  step={step}
                  index={index}
                  total={catalog.steps.length}
                  open={state.openStep === step.id}
                  selectedCount={selectedCount(state, step.productIds)}
                  onToggle={() => dispatch({ type: 'toggleStep', stepId: step.id })}
                >
                  <div className="grid w-full gap-[15px] sm:grid-cols-2">
                    {step.productIds.map((id, i) => {
                      const product = productsById.get(id)
                      if (!product) return null
                      const variantId = activeVariantId(state, product)
                      const key = lineKey(product.id, variantId)
                      const lastOdd = i === step.productIds.length - 1 && step.productIds.length % 2 === 1
                      return (
                        <div key={id} className={lastOdd ? 'sm:col-span-2 sm:mx-auto sm:w-[360px] sm:max-w-full' : 'grid'}>
                          <ProductCard
                            product={product}
                            qty={state.quantities[key] ?? 0}
                            selected={productTotalQty(state, product.id) > 0}
                            activeVariantId={variantId}
                            showActiveChip={productTotalQty(state, product.id) > 0 || product.id in state.activeVariants}
                            limits={lineLimits(state, product, key)}
                            onSelectVariant={(v) => dispatch({ type: 'selectVariant', productId: product.id, variantId: v })}
                            onQtyChange={(qty) => dispatch({ type: 'setQty', key, qty })}
                          />
                        </div>
                      )
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => (next ? goTo(next.id, `step-${next.id}`) : goTo(null, 'review'))}
                    className="flex h-[39px] items-center justify-center rounded-[7px] border border-purple bg-transparent px-6 py-[5px] text-[18px] leading-6 font-semibold text-purple transition-colors hover:bg-purple hover:text-white"
                  >
                    {next ? `Next: ${next.title}` : 'Review your system'}
                  </button>
                </StepSection>
              </div>
            )
          })}
        </div>

        <div id="review" className="w-full shrink-0 scroll-mt-4 xl:sticky xl:top-6 xl:w-[399px]">
          <ReviewPanel
            catalog={catalog}
            state={state}
            onQtyChange={(key, qty) => dispatch({ type: 'setQty', key, qty })}
            onSave={() => saveSystem(state)}
          />
        </div>
      </div>
    </main>
  )
}
