"use client";

import type { ReactNode } from "react";
import { clampScale, MAX_SCALE, MIN_SCALE } from "@/lib/reader/reader-display";

/** The 1 to 10 size control: minus, the current step, plus. */
export function SizeStepper({
  label,
  value,
  onChange,
}: Readonly<{
  label: string;
  value: number;
  onChange: (next: number) => void;
}>) {
  return (
    <div className="settings-drawer__row">
      <h2 className="settings-drawer__label">Font size</h2>
      <div className="settings-drawer__stepper">
        <button
          aria-label={`Decrease ${label} font size`}
          className="qr-pill"
          disabled={value <= MIN_SCALE}
          onClick={() => onChange(clampScale(value - 1))}
          type="button"
        >
          −
        </button>
        <span aria-live="polite" className="settings-drawer__value">
          {value}
        </span>
        <button
          aria-label={`Increase ${label} font size`}
          className="qr-pill"
          disabled={value >= MAX_SCALE}
          onClick={() => onChange(clampScale(value + 1))}
          type="button"
        >
          +
        </button>
      </div>
    </div>
  );
}

/** A toggle chip: on shows a check, like quran.com's word-by-word options. */
export function Chip({
  checked,
  disabled,
  onChange,
  children,
}: Readonly<{
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
}>) {
  return (
    <button
      aria-pressed={checked}
      className="settings-drawer__chip"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      type="button"
    >
      {checked ? <span aria-hidden="true">✓ </span> : null}
      {children}
    </button>
  );
}

export function toggle<T extends string>(list: readonly T[], item: T, on: boolean) {
  return on
    ? [...list.filter((entry) => entry !== item), item]
    : list.filter((entry) => entry !== item);
}
