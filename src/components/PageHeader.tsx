import type { ReactNode } from "react";

/** Page opening for inner pages: one big left-aligned title and a lead. */
const PageHeader = ({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) => (
  <section className="pb-16 pt-[calc(var(--nav-h)+clamp(3rem,10vh,7rem))] md:pb-24">
    <div className="container-site">
      <h1 className="text-step-1 max-w-[16ch]">{title}</h1>
      {lead && <p className="text-lead mt-8 max-w-[48ch] text-muted-foreground">{lead}</p>}
      {children}
    </div>
  </section>
);

export default PageHeader;
