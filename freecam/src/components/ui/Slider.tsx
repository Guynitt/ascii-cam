'use client';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Formatted value shown beside the label. */
  display: string;
  /** 0..1 from `axisPressure`; tints the thumb as the stop approaches. */
  pressure?: number;
  onChange: (value: number) => void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  display,
  pressure = 0,
  onChange,
}: SliderProps) {
  const pressed = pressure > 0;
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-4 pb-1.5">
        <span className="label">{label}</span>
        <span className={`readout ${pressed ? 'text-limit' : ''}`}>{display}</span>
      </div>
      <input
        type="range"
        className="fc-slider"
        data-pressed={pressed}
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
