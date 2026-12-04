import type { ReactNode, TransitionEvent } from 'react'
import type { Step } from '../types'

interface StepSectionProps {
  step: Step
  index: number
  total: number
  open: boolean
  selectedCount: number
  onToggle: () => void
  /** Fires when the open/close animation finishes. */
  onSettled?: () => void
  children: ReactNode
}

const EASE = 'duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none'

export function StepSection({ step, index, total, open, selectedCount, onToggle, onSettled, children }: StepSectionProps) {
  const panelId = `step-panel-${step.id}`
  const headerId = `step-header-${step.id}`

  const handleTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && e.propertyName === 'grid-template-rows') onSettled?.()
  }

  return (
    <section
      data-testid={`step-${step.id}`}
      className={`flex flex-col gap-[5px] rounded-[10px] transition-[background-color,padding] ${EASE} ${
        open ? 'bg-panel pt-[15px]' : 'bg-transparent pt-0'
      }`}
    >
      <p
        className={`m-0 px-[15px] leading-none font-medium tracking-[1.6px] text-label uppercase transition-[font-size] ${EASE} ${
          open ? 'text-[12px]' : 'text-[10px]'
        }`}
      >
        Step {index + 1} of {total}
      </p>
      <div
        className={`flex flex-col border-t-[0.5px] border-ink ${open ? '' : 'border-b-[0.5px]'}`}
      >
        <h2 className="m-0">
          <button
            type="button"
            id={headerId}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggle}
            className={`flex w-full items-center gap-[3px] bg-transparent px-[15px] pt-5 text-left transition-[padding] ${EASE} ${
              open ? 'pb-[15px]' : 'pb-5'
            }`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="flex size-[26px] shrink-0 items-center justify-center">
                <img src={step.icon} alt="" className="max-w-none" />
              </span>
              <span className="text-[22px] leading-none font-semibold text-obsidian max-[420px]:text-[19px]">{step.title}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              {(open || selectedCount > 0) && (
                <span className={`text-[14px] leading-4 font-medium text-purple ${open ? '' : 'sm:hidden'}`}>
                  {selectedCount} selected
                </span>
              )}
              <img
                src="/assets/carrot-down.svg"
                alt=""
                width={12}
                height={12}
                className={`transition-transform ${EASE} ${open ? 'rotate-180' : ''}`}
              />
            </span>
          </button>
        </h2>

        {/* Animates height with a 0fr -> 1fr grid row; the panel stays mounted but is hidden and inert while closed. */}
        <div
          id={panelId}
          role="region"
          aria-labelledby={headerId}
          inert={!open}
          onTransitionEnd={handleTransitionEnd}
          className={`grid transition-[grid-template-rows,visibility] ${EASE} ${
            open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className={`flex flex-col items-center gap-[15px] px-[15px] pb-5 transition-opacity ${EASE} ${
                open ? 'opacity-100 delay-75' : 'opacity-0'
              }`}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
