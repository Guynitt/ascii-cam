import type { ReactNode } from 'react';

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line px-4 py-4">
      <header className="mb-4 flex h-4 items-center justify-between">
        <h2 className="label text-fg">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
