import { useReducer, useRef } from 'react'
import catalogData from './data/catalog.json'
import type { Catalog } from './types'
import { activeVariantId, createReducer, lineKey, lineLimits, productsById, productTotalQty, selectedCount } from './lib/bundle'
import { loadSystem, saveSystem } from './lib/storage'
import { StepSection } from './components/StepSection'
import { ProductCard } from './components/ProductCard'
import { ReviewPanel } from './components/ReviewPanel'

const catalog = catalogData as Catalog
const products = productsById(catalog)
const reducer = createReducer(catalog)

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadSystem(catalog) ?? catalog.seed)

  // "Next" scrolls to what it opens once the accordion has finished moving;
  // scrolling mid-animation would aim at where the target was, not where it ends up.
  const pendingScroll = useRef<HTMLElement | null>(null)
  const scrollToPending = () => {
    const el = pendingScroll.current
    pendingScroll.current = null
    if (!el) return
    const { top, bottom } = el.getBoundingClientRect()
    if (top < 0 || bottom > window.innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  /** Opens a step (or closes all, for the review) and moves focus there, since the clicked button collapses away. */
  const goTo = (stepId: string | null) => {
    dispatch({ type: 'openStep', stepId })
    const target = document.getElementById(stepId ? `step-${stepId}` : 'review')
    target?.querySelector<HTMLElement>(stepId ? `#step-header-${stepId}` : '#review-title')?.focus({ preventScroll: true })
    pendingScroll.current = target
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(scrollToPending)
  }

  return (
    <main className="mx-auto w-full max-w-[1196px] px-0 pt-[31px] pb-16 sm:px-6 sm:pt-[49px] xl:box-content xl:px-6">
      <h1 className="m-0 mb-5 px-5 text-center text-[35px] leading-none font-bold text-ink sm:sr-only">{catalog.copy.pageTitle}</h1>
      <div className="flex flex-col gap-7 xl:flex-row xl:items-start xl:gap-[29px]">
        <div data-testid="builder" className="flex min-w-0 flex-1 flex-col gap-[13px]">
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
                  onSettled={scrollToPending}
                >
                  <div className="grid w-full gap-[15px] sm:grid-cols-2">
                    {step.productIds.map((id, i) => {
                      const product = products.get(id)
                      if (!product) return null
                      const variantId = activeVariantId(state, product)
                      const key = lineKey(product.id, variantId)
                      const inSystem = productTotalQty(state, product.id) > 0
                      // An odd card out sits centered on its own row, as in the design.
                      const lastOdd = i === step.productIds.length - 1 && step.productIds.length % 2 === 1
                      return (
                        <div key={id} className={lastOdd ? 'sm:col-span-2 sm:mx-auto sm:w-[360px] sm:max-w-full' : 'grid'}>
                          <ProductCard
                            product={product}
                            currency={catalog.currency}
                            qty={state.quantities[key] ?? 0}
                            inSystem={inSystem}
                            activeVariantId={variantId}
                            showActiveVariant={inSystem || product.id in state.activeVariants}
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
                    onClick={() => goTo(next ? next.id : null)}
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
