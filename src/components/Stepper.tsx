interface StepperProps {
  qty: number
  label: string
  canDecrement: boolean
  canIncrement: boolean
  onChange: (qty: number) => void
  /** card: product-card stepper; line: review-panel stepper. */
  variant: 'card' | 'line'
}

export function Stepper({ qty, label, canDecrement, canIncrement, onChange, variant }: StepperProps) {
  const locked = !canDecrement && !canIncrement && variant === 'line'

  if (variant === 'card') {
    return (
      <div className="flex w-20 shrink-0 items-center justify-center gap-2.5 py-1" role="group" aria-label={`${label} quantity`}>
        <button
          type="button"
          aria-label={`Decrease ${label} quantity`}
          disabled={!canDecrement}
          onClick={() => onChange(qty - 1)}
          className={`flex size-5 items-center justify-center rounded-[4px] border-2 transition-colors ${
            canDecrement ? 'border-gray-200 bg-gray-200 hover:bg-gray-300' : 'border-gray-300 bg-white'
          }`}
        >
          <img src={canDecrement ? '/assets/minus.svg' : '/assets/minus-disabled.svg'} alt="" width={8} height={1.6} />
        </button>
        <span className="min-w-2.5 text-center text-[16px] leading-5 font-medium text-obsidian tabular-nums" aria-live="polite">
          {qty}
        </span>
        <button
          type="button"
          aria-label={`Increase ${label} quantity`}
          disabled={!canIncrement}
          onClick={() => onChange(qty + 1)}
          className={`flex size-5 items-center justify-center rounded-[4px] bg-gray-200 transition-colors hover:bg-gray-300 disabled:opacity-40 disabled:hover:bg-gray-200`}
        >
          <img src="/assets/plus.svg" alt="" width={8} height={8} />
        </button>
      </div>
    )
  }

  const btn = (enabled: boolean) =>
    `flex size-5 items-center justify-center rounded-[4px] transition-colors ${
      locked ? 'border border-gray-400 bg-disabled' : enabled ? 'bg-white hover:bg-gray-300' : 'bg-white [&>img]:opacity-40'
    }`

  return (
    <div className="flex w-[72px] shrink-0 items-center justify-between py-1" role="group" aria-label={`${label} quantity`}>
      <button type="button" aria-label={`Decrease ${label} quantity`} disabled={!canDecrement} onClick={() => onChange(qty - 1)} className={btn(canDecrement)}>
        <img src="/assets/review-minus.svg" alt="" width={8} height={1.6} />
      </button>
      <span className="min-w-2 text-center text-[14px] leading-4 font-semibold text-obsidian tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button type="button" aria-label={`Increase ${label} quantity`} disabled={!canIncrement} onClick={() => onChange(qty + 1)} className={btn(canIncrement)}>
        <img src="/assets/review-plus.svg" alt="" width={8} height={8} />
      </button>
    </div>
  )
}
