import { useEffect, useState } from 'react'
import type { BundleState, Catalog } from '../types'
import { formatMoney, lineLimits, reviewLines, totals, type ReviewLine } from '../lib/bundle'
import { Stepper } from './Stepper'

interface ReviewPanelProps {
  catalog: Catalog
  state: BundleState
  onQtyChange: (key: string, qty: number) => void
  onSave: () => void
}

function Price({ compareAt, price, suffix = '' }: { compareAt?: number; price: number; suffix?: string }) {
  return (
    <div className="flex shrink-0 flex-col items-end justify-center text-right text-[14px] leading-4 tracking-[0.07px] whitespace-nowrap">
      {compareAt !== undefined && compareAt !== price && (
        <s className="font-medium text-gray-600">
          <span className="sr-only">Was </span>
          {formatMoney(compareAt)}
          {suffix}
        </s>
      )}
      <span className="font-semibold text-purple">{price === 0 ? 'FREE' : formatMoney(price) + suffix}</span>
    </div>
  )
}

function Thumb({ src, inset = false }: { src: string; inset?: boolean }) {
  return (
    <span className="relative flex size-[41px] shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white">
      <img src={src} alt="" className={inset ? 'size-[80%] object-contain' : 'size-full object-contain'} />
    </span>
  )
}

export function ReviewPanel({ catalog, state, onQtyChange, onSave }: ReviewPanelProps) {
  const lines = reviewLines(catalog, state)
  const { total, compareTotal, savings, monthly } = totals(catalog, lines)
  const [notice, setNotice] = useState<'saved' | 'checkout' | null>(null)

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  // Several variants of one product in the system: label each line with its variant.
  const variantCounts = new Map<string, number>()
  for (const l of lines) variantCounts.set(l.product.id, (variantCounts.get(l.product.id) ?? 0) + 1)

  const groups = catalog.categories
    .map((c) => ({ ...c, lines: lines.filter((l) => l.product.category === c.id) }))
    .filter((g) => g.lines.length > 0)

  const renderLine = (l: ReviewLine) => {
    const limits = lineLimits(state, l.product, l.key)
    const showVariant = l.variantLabel && (variantCounts.get(l.product.id) ?? 0) > 1
    const name = showVariant ? `${l.product.name}, ${l.variantLabel}` : l.product.name
    return (
      <li key={l.key} data-line={l.key} className="flex items-center gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Thumb src={l.product.image} inset={l.product.category === 'sensors'} />
          <p className="m-0 min-w-0 flex-1 text-[14px] leading-4 font-medium tracking-[0.07px] text-obsidian">
            {l.product.name}
            {showVariant && <span className="text-gray-600"> · {l.variantLabel}</span>}
          </p>
          <Stepper
            variant="line"
            qty={l.qty}
            label={name}
            canDecrement={limits.canDecrement}
            canIncrement={limits.canIncrement}
            onChange={(q) => onQtyChange(l.key, q)}
          />
        </div>
        <Price compareAt={l.compareAt} price={l.price} />
      </li>
    )
  }

  const renderPlan = (l: ReviewLine) => (
    <div key={l.key} data-line={l.key} className="flex items-start justify-between">
      <div className="flex items-center gap-[3px]">
        <img src={l.product.image} alt="" width={20} height={23.7} />
        <p className="m-0 text-[16px] leading-none font-bold tracking-[-0.032px] text-black">
          {l.product.brandPrefix ?? l.product.name} <span className="text-purple">{l.product.brandName}</span>
        </p>
      </div>
      <Price compareAt={l.compareAt} price={l.price} suffix={l.product.priceSuffix} />
    </div>
  )

  return (
    <aside data-figma="review" aria-labelledby="review-title" className="flex flex-col gap-[5px] rounded-[10px] bg-panel pt-[15px]">
      <p className="m-0 px-[15px] text-[12px] leading-none font-medium tracking-[1.6px] text-label uppercase">Review</p>

      <div className="grid gap-x-10 gap-y-2.5 px-5 pt-5 pb-[31px] lg:grid-cols-[minmax(0,1fr)_minmax(0,390px)] sm:px-8 lg:px-[49px] xl:grid-cols-1 xl:pr-[29px] xl:pl-5">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-[5px] tracking-[0.6px]">
            <h2 id="review-title" className="m-0 text-[22px] leading-none font-semibold text-ink">
              Your security system
            </h2>
            <p className="m-0 text-[14px] leading-[1.3] font-medium text-ink-75">
              Review your personalized protection system designed to keep what matters most safe.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {groups.map((g) => (
              <div key={g.id} className="flex flex-col gap-2 border-t border-gray-400 pt-[15px]">
                <h3 className="m-0 text-[12px] leading-4 font-normal tracking-[0.36px] text-gray-500 uppercase">{g.label}</h3>
                {g.id === 'plan' ? (
                  g.lines.map(renderPlan)
                ) : (
                  <ul className={`m-0 flex list-none flex-col p-0 ${g.id === 'cameras' ? 'gap-3' : 'gap-2'}`}>{g.lines.map(renderLine)}</ul>
                )}
              </div>
            ))}

            <div className="flex items-center gap-4 border-t border-gray-400 pt-[15px]">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="relative size-[41px] shrink-0 overflow-hidden rounded-[5px] bg-white">
                  <img src={catalog.shipping.icon} alt="" className="absolute top-[5.9px] left-1.5 size-[29px]" />
                </span>
                <p className="m-0 flex-1 text-[14px] leading-4 font-medium tracking-[0.07px] text-obsidian">{catalog.shipping.label}</p>
              </div>
              <Price compareAt={catalog.shipping.compareAt} price={catalog.shipping.price} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 lg:pt-2.5 xl:pt-0">
          <div className="flex flex-col gap-1">
            {/* Badge + totals side by side; on the two-column tablet layout the returns note sits beside the badge and the totals drop below. */}
            <div className="grid grid-cols-[78px_minmax(0,1fr)] items-center gap-x-3 lg:grid-cols-[100px_minmax(0,1fr)] xl:grid-cols-[78px_minmax(0,1fr)]">
              <img
                src={catalog.guaranteeBadge}
                alt="100% Wyze satisfaction guarantee: try worry-free for 30 days"
                className="size-[78px] object-cover lg:size-[100px] xl:size-[78px]"
              />
              <div className="hidden lg:block xl:hidden">
                <p className="m-0 text-[16px] leading-[1.3] font-semibold text-obsidian">30-day hassle-free returns</p>
                <p className="m-0 mt-2 text-[14px] leading-[1.3] font-medium text-ink-75">
                  If you’re not totally in love with the product, we will refund you 100%.
                </p>
              </div>
              <div className="flex flex-col items-end justify-center gap-2 lg:col-span-2 lg:flex-row lg:items-center lg:justify-between lg:pt-3 xl:col-span-1 xl:flex-col xl:items-end xl:pt-0">
                <Totals label={catalog.financing.label} monthly={monthly} compareTotal={compareTotal} total={total} />
              </div>
            </div>

            <div className="flex flex-col gap-1 pt-2.5">
              <p className="m-0 text-center text-[12px] leading-none font-semibold tracking-[-0.056px] text-teal" aria-live="polite">
                {savings > 0 ? `Congrats! You’re saving ${formatMoney(savings)} on your security bundle!` : ' '}
              </p>
              <button
                type="button"
                onClick={() => setNotice('checkout')}
                className="w-full rounded-[4px] bg-purple px-4 py-[13px] text-[17px] leading-[normal] font-bold text-white transition-colors hover:bg-[#3f22b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple"
              >
                Checkout
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onSave()
              setNotice('saved')
            }}
            className="bg-transparent text-center text-[14px] leading-[1.2] font-normal tracking-[-0.016px] text-label italic underline hover:text-purple"
          >
            Save my system for later
          </button>
          <p role="status" className={notice ? 'm-0 text-center text-[13px] leading-[1.3] font-medium text-teal' : 'sr-only'}>
            {notice === 'saved' && 'Saved! Your system will be here when you come back.'}
            {notice === 'checkout' && 'Checkout isn’t available in this prototype, but your system is ready.'}
          </p>
        </div>
      </div>
    </aside>
  )
}

function Totals({ label, monthly, compareTotal, total }: { label: string; monthly: number; compareTotal: number; total: number }) {
  const pill = (
    <span className="rounded-[3px] bg-purple px-2 py-[5px] text-[12px] leading-[9px] font-medium tracking-[-0.6px] whitespace-nowrap text-white">
      {label} {formatMoney(monthly)}/mo
    </span>
  )
  const amounts = (
    <p className="m-0 flex items-baseline gap-2 whitespace-nowrap" data-figma="total">
      {compareTotal > total && (
        <s className="text-[18px] leading-5 font-medium tracking-[0.045px] text-gray-600">
          <span className="sr-only">Was </span>
          {formatMoney(compareTotal)}
        </s>
      )}
      <span className="text-[24px] leading-8 font-bold tracking-[-0.03px] text-purple">
        <span className="sr-only">Total </span>
        {formatMoney(total)}
      </span>
    </p>
  )
  return (
    <>
      {pill}
      {amounts}
    </>
  )
}
