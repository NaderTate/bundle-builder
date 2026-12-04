interface StepperProps {
  qty: number
  label: string
  canDecrement: boolean
  canIncrement: boolean
  onChange: (qty: number) => void
  /** card: on product cards. line: in the review panel. */
  variant: 'card' | 'line'
}

// The design draws the two steppers differently: cards use filled grey buttons, review lines use white ones
// and show a locked style when neither button can be used (the required hub).
const styles = {
  card: {
    root: 'w-20 justify-center gap-2.5',
    count: 'min-w-2.5 text-[16px] leading-5 font-medium',
    button: (enabled: boolean) =>
      enabled ? 'border-2 border-gray-200 bg-gray-200 hover:bg-gray-300' : 'border-2 border-gray-300 bg-white',
    plusDisabled: 'border-2 border-gray-200 bg-gray-200 opacity-40',
    minusIcon: (enabled: boolean) => (enabled ? '/assets/minus.svg' : '/assets/minus-disabled.svg'),
    plusIcon: '/assets/plus.svg',
  },
  line: {
    root: 'w-[72px] justify-between',
    count: 'min-w-2 text-[14px] leading-4 font-semibold',
    button: (enabled: boolean) => (enabled ? 'bg-white hover:bg-gray-300' : 'bg-white [&>img]:opacity-40'),
    plusDisabled: 'bg-white [&>img]:opacity-40',
    minusIcon: () => '/assets/review-minus.svg',
    plusIcon: '/assets/review-plus.svg',
  },
}

const LOCKED = 'border border-gray-400 bg-disabled'

export function Stepper({ qty, label, canDecrement, canIncrement, onChange, variant }: StepperProps) {
  const s = styles[variant]
  const locked = variant === 'line' && !canDecrement && !canIncrement
  const button = (kind: 'minus' | 'plus') => {
    const enabled = kind === 'minus' ? canDecrement : canIncrement
    const look = locked ? LOCKED : kind === 'plus' && !enabled ? s.plusDisabled : s.button(enabled)
    return (
      <button
        type="button"
        aria-label={`${kind === 'minus' ? 'Decrease' : 'Increase'} ${label} quantity`}
        disabled={!enabled}
        onClick={() => onChange(kind === 'minus' ? qty - 1 : qty + 1)}
        className={`flex size-5 items-center justify-center rounded-[4px] transition-colors ${look}`}
      >
        {kind === 'minus' ? (
          <img src={s.minusIcon(enabled)} alt="" className="h-[1.6px] w-2" />
        ) : (
          <img src={s.plusIcon} alt="" width={8} height={8} />
        )}
      </button>
    )
  }

  return (
    <div role="group" aria-label={`${label} quantity`} className={`flex shrink-0 items-center py-1 ${s.root}`}>
      {button('minus')}
      <span className={`text-center text-obsidian tabular-nums ${s.count}`}>{qty}</span>
      {button('plus')}
    </div>
  )
}
