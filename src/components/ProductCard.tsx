import type { Product } from '../types'
import { formatMoney, formatPrice, savingsPercent, type StepperLimits } from '../lib/bundle'
import { Stepper } from './Stepper'

interface ProductCardProps {
  product: Product
  currency: string
  qty: number
  inSystem: boolean
  activeVariantId?: string
  /** Neutral chips until the product is in the system or a color has been picked, as in the design. */
  showActiveVariant: boolean
  limits: StepperLimits
  onSelectVariant: (variantId: string) => void
  onQtyChange: (qty: number) => void
}

export function ProductCard({
  product,
  currency,
  qty,
  inSystem,
  activeVariantId,
  showActiveVariant,
  limits,
  onSelectVariant,
  onQtyChange,
}: ProductCardProps) {
  const titleId = `product-${product.id}-title`
  const savings = product.savingsBadge ? savingsPercent(product) : 0

  return (
    <article
      data-product={product.id}
      aria-labelledby={titleId}
      className={`relative flex items-center overflow-hidden rounded-[10px] bg-white p-[11px] max-[420px]:gap-3 ${
        inSystem ? 'gap-[19px] border-2 border-purple/70' : 'gap-[13px] border-0'
      }`}
    >
      <div className="relative w-[101px] shrink-0 self-stretch max-[420px]:w-[84px]">
        <img src={product.image} alt="" loading="lazy" className="absolute inset-0 m-auto max-h-full w-full object-contain" />
        {/* Square spacer: keeps the image column from collapsing when the text is short. */}
        <div className="aspect-square w-full" />
        {savings > 0 && (
          <span className="absolute top-0 left-0 rounded-[10px] bg-purple px-1.5 py-0.5 text-[12px] font-semibold whitespace-nowrap text-white">
            Save {savings}%
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 xl:max-w-[218px]">
        <div className="flex flex-col gap-2 tracking-[0.6px]">
          <h3 id={titleId} className="m-0 text-[16px] leading-none font-semibold text-ink">
            {product.name}
            {product.required && ' (Required)'}
          </h3>
          <p className="m-0 text-[12px] leading-[1.3] font-medium text-ink-75">
            {product.description}{' '}
            <a href={product.learnMoreUrl} target="_blank" rel="noreferrer" className="text-link underline">
              Learn More<span className="sr-only"> about {product.name} (opens in a new tab)</span>
            </a>
          </p>
        </div>

        {product.variants && product.variants.length > 0 && (
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
            <legend className="sr-only">{product.name} color</legend>
            {product.variants.map((v) => {
              const checked = showActiveVariant && v.id === activeVariantId
              return (
                <label
                  key={v.id}
                  className={`relative flex h-[26px] w-[65px] cursor-pointer items-center justify-center gap-0.5 rounded-[2px] border-[0.5px] px-[3px] py-px transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-1 has-[input:focus-visible]:outline-purple ${
                    checked ? 'border-teal bg-teal-tint' : 'border-chip-border bg-white hover:border-gray-600'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${product.id}-variant`}
                    value={v.id}
                    checked={checked}
                    onChange={() => onSelectVariant(v.id)}
                    className="absolute inset-0 m-0 cursor-pointer appearance-none opacity-0"
                  />
                  <img src={v.swatch} alt="" className="size-[22px] shrink-0 object-contain" />
                  <span className="text-[10px] leading-none font-medium tracking-[0.6px] text-ink">{v.label}</span>
                </label>
              )
            })}
          </fieldset>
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
                {formatMoney(product.compareAt, currency)}
                {product.priceSuffix}
              </s>
            )}
            <span className="text-gray-70">{formatPrice(product.price, currency, product.priceSuffix)}</span>
          </div>
        </div>
      </div>
    </article>
  )
}
