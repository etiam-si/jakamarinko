"use client";

import type { Service } from "@jakamarinko/api";
import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { termsFor } from "./guide";

// What a service is, in everyday words, from the catalog.
export type About = { what: string; preparation: string[]; included: string[] };

// "What happens, how long, how to prepare": folded under a service so the list stays short, open in one tap.
export function AboutService({ service, about }: { service: Service; about?: About }) {
  const t = useTranslations("booking.about");
  const words = termsFor(service.id);
  return (
    <details className="group rounded-xl border bg-muted/40 text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2 font-medium focus-visible:ring-[3px] focus-visible:ring-ring/25 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        {t("summary")}
        <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="flex flex-col gap-4 border-t px-4 pt-3 pb-4">
        {about?.what && <Part title={t("what")}>{about.what}</Part>}
        <Part title={t("long")}>{t("minutes", { count: service.durationMin })}</Part>
        {!!about?.preparation.length && <Part title={t("prepare")} items={about.preparation} />}
        {!!about?.included.length && <Part title={t("get")} items={about.included} />}
        {words.length > 0 && (
          <Part title={t("words")}>
            <ul className="flex flex-col gap-1.5">
              {words.map((w) => (
                <li key={w}>{t.rich(`terms.${w}`, { b: (c) => <strong className="font-semibold text-foreground">{c}</strong> })}</li>
              ))}
            </ul>
          </Part>
        )}
      </div>
    </details>
  );
}

function Part({ title, items, children }: { title: string; items?: string[]; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="font-semibold">{title}</h3>
      {items ? (
        <ul className="flex flex-col gap-1.5">
          {items.map((i) => (
            <li key={i} className="flex items-start gap-2 text-pretty text-muted-foreground">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {i}
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-pretty text-muted-foreground">{children}</div>
      )}
    </div>
  );
}
