import type { ReactNode } from 'react'
import type { Step } from '../types'

interface StepSectionProps {
  step: Step
  index: number
  total: number
  open: boolean
  selectedCount: number
  onToggle: () => void
  children: ReactNode
}

export function StepSection({ step, index, total, open, selectedCount, onToggle, children }: StepSectionProps) {
  const panelId = `step-panel-${step.id}`
  const headerId = `step-header-${step.id}`
  return (
    <section
      data-figma={`step-${step.id}`}
      className={`flex flex-col gap-[5px] ${open ? 'rounded-[10px] bg-panel pt-[15px]' : ''}`}
    >
      <p className={`m-0 px-[15px] leading-none font-medium tracking-[1.6px] text-label uppercase ${open ? 'text-[12px]' : 'text-[10px]'}`}>
        Step {index + 1} of {total}
      </p>
      <div className={`flex flex-col border-t-[0.5px] border-ink ${open ? 'gap-[15px] px-[15px] py-5' : 'border-b-[0.5px]'}`}>
        <h2 className="m-0">
          <button
            type="button"
            id={headerId}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggle}
            className={`flex w-full items-center gap-[3px] bg-transparent text-left ${open ? '' : 'px-[15px] py-5'}`}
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
              <img src={open ? '/assets/carrot-up.svg' : '/assets/carrot-down.svg'} alt="" width={12} height={12} />
            </span>
          </button>
        </h2>
        {open && (
          <div id={panelId} role="region" aria-labelledby={headerId} className="flex flex-col items-center gap-[15px]">
            {children}
          </div>
        )}
      </div>
    </section>
  )
}
