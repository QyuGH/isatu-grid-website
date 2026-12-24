import type { ReactNode } from 'react';

interface OfficerPageShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function OfficerPageShell({ title, description, children }: OfficerPageShellProps) {
  return (
    <div className="flex-1 flex flex-col bg-white">
      <section className="bg-neutral-950 text-white border-b border-neutral-800 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:24px_24px]">
        <div className="w-full max-w-[1440px] px-8 py-10">
          <h1 className="heading-2 text-white">{title}</h1>
          <p className="body-sm text-neutral-400 mt-1">{description}</p>
        </div>
      </section>

      <section className="flex flex-1 bg-white text-black justify-center">
        <div className="w-full max-w-[1440px] px-8 py-8">{children}</div>
      </section>
    </div>
  );
}
