"use client";

/**
 * Єдиний степер кроків (розумне планування, розсадка, конструктор сайту; як в апці — ui/stepper):
 * кружечок із цифрою, праворуч слово, між кроками лінія на всю вільну ширину.
 * Пройдений крок — чорний кружечок із галочкою, поточний — лаймовий, наступні — сірі.
 */
import { Fragment } from "react";

export type StepperItem<T extends string | number = string> = { id: T; label: string };

type Props<T extends string | number> = {
  steps: readonly StepperItem<T>[];
  /** id поточного кроку */
  active: T;
  "aria-label"?: string;
  /** Якщо задано — кроки натискні (конструктор сайту). */
  onSelect?: (id: T) => void;
  className?: string;
};

function IconStepDone() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M2.5 6.2 4.8 8.5 9.5 3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Stepper<T extends string | number>({
  steps,
  active,
  onSelect,
  className,
  "aria-label": ariaLabel,
}: Props<T>) {
  const activeIndex = steps.findIndex((item) => item.id === active);
  return (
    <ol className={["fata-stepper", className].filter(Boolean).join(" ")} aria-label={ariaLabel}>
      {steps.map((item, index) => {
        const done = index < activeIndex;
        const current = index === activeIndex;
        const stepClass = `fata-stepper__step${current ? " fata-stepper__step--current" : ""}${
          done ? " fata-stepper__step--done" : ""
        }`;
        const content = (
          <>
            <span className="fata-stepper__dot">{done ? <IconStepDone /> : index + 1}</span>
            <span className="fata-stepper__label">{item.label}</span>
          </>
        );
        return (
          <Fragment key={String(item.id)}>
            {index > 0 ? (
              <li
                className={`fata-stepper__line${index <= activeIndex ? " fata-stepper__line--on" : ""}`}
                aria-hidden
              />
            ) : null}
            <li className={stepClass} aria-current={current ? "step" : undefined}>
              {onSelect ? (
                <button type="button" className="fata-stepper__button" onClick={() => onSelect(item.id)}>
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
