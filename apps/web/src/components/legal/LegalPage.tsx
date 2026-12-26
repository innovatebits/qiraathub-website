import type { ReactNode } from "react";
import { legalConfig } from "../../lib/site/legal-config";

export function LegalPage({ title, intro, children }: Readonly<{ title: string; intro: string; children: ReactNode }>) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">{title}</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">Last updated: {legalConfig.lastUpdated}</p>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">{intro}</p>
      <div className="mt-8 space-y-8 text-[15px] leading-7">{children}</div>
    </main>
  );
}

export function LegalSection({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight text-[var(--green)]">{title}</h2>
      <div className="mt-3 space-y-3 text-[var(--muted)]">{children}</div>
    </section>
  );
}
