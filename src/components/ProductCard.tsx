import type { Product } from '../types'
import { formatMoney, type StepperLimits } from '../lib/bundle'
import { Stepper } from './Stepper'

interface ProductCardProps {
  product: Product
  qty: number
  selected: boolean
  activeVariantId?: string
  /** The design highlights the active chip once the product is in the system or a color was picked. */
  showActiveChip: boolean
  limits: StepperLimits
  onSelectVariant: (variantId: string) => void
  onQtyChange: (qty: number) => void
}

export function ProductCard({ product, qty, selected, activeVariantId, showActiveChip, limits, onSelectVariant, onQtyChange }: ProductCardProps) {
  const suffix = product.priceSuffix ?? ''
  return (
    <article
      data-figma="product-card"
      data-product={product.id}
      aria-label={product.name}
      className={`relative flex items-center overflow-hidden rounded-[10px] bg-white p-[11px] max-[420px]:gap-3 ${
        selected ? 'gap-[19px] border-2 border-purple/70' : 'gap-[13px] border-0'
      }`}
    >
      <div className="relative w-[101px] shrink-0 self-stretch max-[420px]:w-[84px]">
        <img src={product.image} alt="" className="absolute inset-0 m-auto max-h-full w-full object-contain" loading="lazy" />
        {/* keeps a sensible height when the text column is short */}
        <div className="aspect-square w-full" aria-hidden />
        {product.badge && (
          <span className="absolute top-0 left-0 rounded-[10px] bg-purple px-1.5 py-0.5 text-[12px] font-semibold whitespace-nowrap text-white">
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 xl:max-w-[218px]">
        <div className="flex flex-col gap-2 tracking-[0.6px]">
          <h3 className="m-0 text-[16px] leading-none font-semibold text-ink">{product.name}</h3>
          <p className="m-0 text-[12px] leading-[1.3] font-medium text-ink-75">
            {product.description}{' '}
            <a href={product.learnMoreUrl} target="_blank" rel="noreferrer" className="text-link underline">
              Learn More
            </a>
          </p>
        </div>

        {product.variants && product.variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${product.name} color`}>
            {product.variants.map((v) => {
              const active = v.id === activeVariantId
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectVariant(v.id)}
                  className={`flex h-[26px] w-[65px] items-center justify-center gap-0.5 rounded-[2px] border-[0.5px] px-[3px] py-px transition-colors ${
                    active && showActiveChip ? 'border-teal bg-[rgb(29_240_187/0.04)]' : 'border-chip-border bg-white hover:border-gray-600'
                  }`}
                >
                  <img src={v.swatch} alt="" className="size-[22px] shrink-0 object-contain" />
                  <span className="text-[10px] leading-none font-medium tracking-[0.6px] text-ink">{v.label}</span>
                </button>
              )
            })}
          </div>
        )}

        <div className="flex items-end gap-2.5">
          <Stepper
            variant="card"
            qty={qty}
            label={product.name}
            canDecrement={limits.canDecrement}
            canIncrement={limits.canIncrement}
            onChange={onQtyChange}
          />
          <div className="flex flex-1 flex-col items-end justify-center gap-[3px] text-right text-[16px] leading-none font-normal tracking-[0.6px]">
            {product.compareAt !== undefined && (
              <s className="text-sale">
                <span className="sr-only">Was </span>
                {formatMoney(product.compareAt)}
                {suffix}
              </s>
            )}
            <span className="text-gray-70">
              {product.price === 0 ? 'FREE' : formatMoney(product.price) + suffix}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
