import { useEffect, useState } from 'react'
import type { BundleState, Catalog, Category } from '../types'
import { formatMoney, formatPrice, lineLimits, reviewLines, totals, type ReviewLine } from '../lib/bundle'
import { Stepper } from './Stepper'

interface ReviewPanelProps {
  catalog: Catalog
  state: BundleState
  onQtyChange: (key: string, qty: number) => void
  /** Returns false when the system could not be saved. */
  onSave: () => boolean
}

const NOTICES = {
  saved: 'Saved! Your system will be here when you come back.',
  saveFailed: 'Couldn’t save: your browser is blocking storage for this site.',
  checkout: 'Checkout isn’t available in this prototype, but your system is ready.',
}

export function ReviewPanel({ catalog, state, onQtyChange, onSave }: ReviewPanelProps) {
  const { currency } = catalog
  const lines = reviewLines(catalog, state)
  const { total, compareTotal, savings, monthly } = totals(catalog, lines)

  // `at` makes a repeated click a new notice, so the message and its timer restart.
  const [notice, setNotice] = useState<{ kind: keyof typeof NOTICES; at: number } | null>(null)
  const notify = (kind: keyof typeof NOTICES) => setNotice({ kind, at: Date.now() })
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  // A line names its color only when several colors of the same product are in the system.
  const linesPerProduct = new Map<string, number>()
  for (const l of lines) linesPerProduct.set(l.product.id, (linesPerProduct.get(l.product.id) ?? 0) + 1)

  const groups = catalog.categories
    .map((category) => ({ category, lines: lines.filter((l) => l.product.category === category.id) }))
    .filter((g) => g.lines.length > 0)

  const price = (amount: number, compareAt?: number, suffix?: string) => (
    <div className="flex shrink-0 flex-col items-end justify-center text-right text-[14px] leading-4 tracking-[0.07px] whitespace-nowrap">
      {compareAt !== undefined && compareAt !== amount && (
        <s className="font-medium text-gray-600">
          <span className="sr-only">Was </span>
          {formatMoney(compareAt, currency)}
          {suffix}
        </s>
      )}
      <span className="font-semibold text-purple">{formatPrice(amount, currency, suffix)}</span>
    </div>
  )

  const productLine = (l: ReviewLine, category: Category) => {
    const limits = lineLimits(state, l.product, l.key)
    const showVariant = l.variantLabel !== undefined && (linesPerProduct.get(l.product.id) ?? 0) > 1
    return (
      <li key={l.key} data-line={l.key} className="flex items-center gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-[41px] shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white">
            <img src={l.product.image} alt="" className={`object-contain ${category.insetThumbnails ? 'size-[80%]' : 'size-full'}`} />
          </span>
          <p className="m-0 min-w-0 flex-1 text-[14px] leading-4 font-medium tracking-[0.07px] text-obsidian">
            {l.product.name}
            {l.product.required && ' (Required)'}
            {showVariant && <span className="text-gray-600"> · {l.variantLabel}</span>}
          </p>
          <Stepper
            variant="line"
            qty={l.qty}
            label={showVariant ? `${l.product.name}, ${l.variantLabel}` : l.product.name}
            canDecrement={limits.canDecrement}
            canIncrement={limits.canIncrement}
            onChange={(q) => onQtyChange(l.key, q)}
          />
        </div>
        {price(l.price, l.compareAt)}
      </li>
    )
  }

  const planLine = (l: ReviewLine) => (
    <li key={l.key} data-line={l.key} className="flex items-start justify-between">
      <div className="flex items-center gap-[3px]">
        <img src={l.product.image} alt="" className="h-[23.7px] w-5" />
        <p className="m-0 text-[16px] leading-none font-bold tracking-[-0.032px] text-black">
          {l.product.brandPrefix ?? l.product.name} <span className="text-purple">{l.product.brandName}</span>
        </p>
      </div>
      {price(l.price, l.compareAt, l.product.priceSuffix)}
    </li>
  )

  return (
    <aside data-testid="review" aria-labelledby="review-title" className="flex flex-col gap-[5px] rounded-[10px] bg-panel pt-[15px]">
      <p className="m-0 px-[15px] text-[12px] leading-none font-medium tracking-[1.6px] text-label uppercase">Review</p>

      <div className="grid gap-x-10 gap-y-2.5 px-5 pt-5 pb-[31px] sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,390px)] lg:px-[49px] xl:grid-cols-1 xl:pr-[29px] xl:pl-5">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-[5px] tracking-[0.6px]">
            <h2 id="review-title" tabIndex={-1} className="m-0 text-[22px] leading-none font-semibold text-ink focus:outline-none">
              {catalog.copy.reviewTitle}
            </h2>
            <p className="m-0 text-[14px] leading-[1.3] font-medium text-ink-75">{catalog.copy.reviewSubtitle}</p>
          </div>

          {groups.map(({ category, lines }) => (
            <section key={category.id} aria-labelledby={`review-${category.id}`} className="flex flex-col gap-2 border-t border-gray-400 pt-[15px]">
              <h3 id={`review-${category.id}`} className="m-0 text-[12px] leading-4 font-normal tracking-[0.36px] text-gray-500 uppercase">
                {category.label}
              </h3>
              <ul className="m-0 flex list-none flex-col p-0" style={{ gap: category.lineGap ?? 8 }}>
                {lines.map((l) => (category.layout === 'plan' ? planLine(l) : productLine(l, category)))}
              </ul>
            </section>
          ))}

          <div className="flex items-center gap-4 border-t border-gray-400 pt-[15px]">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-[41px] shrink-0 items-center justify-center rounded-[5px] bg-white">
                <img src={catalog.shipping.icon} alt="" className="size-[29px]" />
              </span>
              <p className="m-0 flex-1 text-[14px] leading-4 font-medium tracking-[0.07px] text-obsidian">{catalog.shipping.label}</p>
            </div>
            {price(catalog.shipping.price, catalog.shipping.compareAt)}
          </div>
        </div>

        <div className="flex flex-col gap-2 lg:pt-2.5 xl:pt-0">
          {/* Desktop: badge beside the totals. Tablet (two columns): the returns note sits beside the badge, totals drop below. */}
          <div className="grid grid-cols-[78px_minmax(0,1fr)] items-center gap-x-3 lg:grid-cols-[100px_minmax(0,1fr)] xl:grid-cols-[78px_minmax(0,1fr)]">
            <img src={catalog.guarantee.badge} alt={catalog.guarantee.badgeAlt} className="size-[78px] object-cover lg:size-[100px] xl:size-[78px]" />
            <div className="hidden lg:block xl:hidden">
              <p className="m-0 text-[16px] leading-[1.3] font-semibold text-obsidian">{catalog.guarantee.title}</p>
              <p className="m-0 mt-2 text-[14px] leading-[1.3] font-medium text-ink-75">{catalog.guarantee.body}</p>
            </div>
            <div className="flex flex-col items-end justify-center gap-2 lg:col-span-2 lg:flex-row lg:items-center lg:justify-between lg:pt-3 xl:col-span-1 xl:flex-col xl:items-end xl:pt-0">
              <span className="rounded-[3px] bg-purple px-2 py-[5px] text-[12px] leading-[9px] font-medium tracking-[-0.6px] whitespace-nowrap text-white">
                {catalog.financing.label} {formatMoney(monthly, currency)}/mo
              </span>
              <p data-testid="total" className="m-0 flex items-baseline gap-2 whitespace-nowrap">
                {compareTotal > total && (
                  <s className="text-[18px] leading-5 font-medium tracking-[0.045px] text-gray-600">
                    <span className="sr-only">Was </span>
                    {formatMoney(compareTotal, currency)}
                  </s>
                )}
                <span className="text-[24px] leading-8 font-bold tracking-[-0.03px] text-purple">
                  <span className="sr-only">Total </span>
                  {formatMoney(total, currency)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1 pt-1.5">
            <p className="m-0 min-h-3 text-center text-[12px] leading-none font-semibold tracking-[-0.056px] text-teal">
              {savings > 0 && `Congrats! You’re saving ${formatMoney(savings, currency)} on your security bundle!`}
            </p>
            <button
              type="button"
              onClick={() => notify('checkout')}
              className="w-full rounded-[4px] bg-purple px-4 py-[13px] text-[17px] leading-[normal] font-bold text-white transition-colors hover:bg-purple-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple"
            >
              Checkout
            </button>
          </div>

          <button
            type="button"
            onClick={() => notify(onSave() ? 'saved' : 'saveFailed')}
            className="bg-transparent text-center text-[14px] leading-[1.2] font-normal tracking-[-0.016px] text-label italic underline hover:text-purple"
          >
            Save my system for later
          </button>
          <p
            role="status"
            className={notice ? `m-0 text-center text-[13px] leading-[1.3] font-medium ${notice.kind === 'saveFailed' ? 'text-sale' : 'text-teal'}` : 'sr-only'}
          >
            {notice && NOTICES[notice.kind]}
          </p>
        </div>
      </div>
    </aside>
  )
}
