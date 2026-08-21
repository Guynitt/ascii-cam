import { Panel } from '@/components/ui/Panel';

const BINDINGS: [string, string][] = [
  ['Drag', 'Orbit'],
  ['Shift + drag', 'Pan'],
  ['Scroll', 'Dolly'],
];

export function ControlsLegend() {
  return (
    <Panel title="Controls">
      <dl className="flex flex-col gap-2">
        {BINDINGS.map(([keys, action]) => (
          <div key={keys} className="flex items-baseline justify-between gap-4">
            <dt className="text-[11px] text-faint">{keys}</dt>
            <dd className="label">{action}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
