import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="space-y-3">
        {eyebrow ? (
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">
            {eyebrow}
          </p>
        ) : null}
        <div>
          <h2 className="font-heading text-3xl text-white sm:text-4xl xl:text-5xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-3 max-w-3xl text-base leading-8 text-slate-300">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
