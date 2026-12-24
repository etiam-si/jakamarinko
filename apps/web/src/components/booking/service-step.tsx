"use client";

import type { Service } from "@jakamarinko/api";
import { Lightbulb } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, FormActions } from "@/components/ui/field";
import { euro } from "@/components/site/site";
import { AboutService, type About } from "./about-service";
import { Choice } from "./choice";
import { goals, levels, needsLevel, recommend, sports, type Answers } from "./guide";

// The first test most people should book comes first, then the best value and the common picks; the rest keep the
// api's order behind "Show more".
const featured = ["lactate-profile", "performance", "vo2max-lactate", "vo2max"];
export const serviceOrder = <S extends { id: string }>(services: S[]) =>
  [...services].sort((a, b) => rank(a.id) - rank(b.id));
const rank = (id: string) => (featured.includes(id) ? featured.indexOf(id) : featured.length);
const firstShown = featured.length;

// Someone who came with a service (a link, or back from the next step) sees the list; everyone else starts with three
// questions that suggest one service, and "show all" is always one tap away.
export function ServiceStep({
  services,
  initial,
  about,
  onContinue,
}: {
  services: Service[];
  initial?: string;
  about: Record<string, About>;
  onContinue: (id: string, guided: boolean) => void;
}) {
  const t = useTranslations("booking.guide");
  const [mode, setMode] = useState<"guide" | "list">(initial ? "list" : "guide");
  return mode === "guide" ? (
    <Guide services={services} about={about} onContinue={(id) => onContinue(id, true)} onSeeAll={() => setMode("list")} />
  ) : (
    <div className="flex flex-col gap-4">
      <Button type="button" variant="ghost" className="h-11 self-start px-3 text-primary" onClick={() => setMode("guide")}>
        <Lightbulb aria-hidden />
        {t("helpMe")}
      </Button>
      <ServiceList services={services} initial={initial} about={about} onContinue={(id) => onContinue(id, false)} />
    </div>
  );
}

function Guide({
  services,
  about,
  onContinue,
  onSeeAll,
}: {
  services: Service[];
  about: Record<string, About>;
  onContinue: (id: string) => void;
  onSeeAll: () => void;
}) {
  const t = useTranslations("booking.guide");
  const format = useFormatter();
  const [answers, setAnswers] = useState<Answers>({});
  const id = recommend(answers, services.map((s) => s.id));
  const service = services.find((s) => s.id === id);
  const why = (s: Service) => (t.has(`why.${s.id}`) ? t(`why.${s.id}`) : null);

  // The suggestion appears under the questions: bring it into view the first time (on a phone it's below the fold).
  const suggestion = useRef<HTMLElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!service || shown.current) return;
    shown.current = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    suggestion.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [service]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-pretty">{t("intro")}</p>
        <p className="text-sm text-muted-foreground">{t("private")}</p>
      </div>

      <Question name="sport" options={sports} value={answers.sport} onChange={(sport) => setAnswers({ ...answers, sport })} />
      {answers.sport && (
        <Question name="goal" options={goals} value={answers.goal} onChange={(goal) => setAnswers({ ...answers, goal })} />
      )}
      {answers.goal && needsLevel(answers) && (
        <Question name="level" options={levels} value={answers.level} onChange={(level) => setAnswers({ ...answers, level })} />
      )}

      {service && (
        <section
          ref={suggestion}
          aria-labelledby="guide-suggestion"
          data-testid="guide-suggestion"
          className="flex scroll-mb-6 flex-col gap-3 rounded-xl border border-primary bg-primary/[0.04] p-4 ring-1 ring-primary sm:p-5"
        >
          <span className="flex items-center gap-1.5 font-mono text-xs tracking-wider text-primary uppercase">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-signal" />
            {t("suggested")}
          </span>
          <div className="flex items-start justify-between gap-4">
            <h3 id="guide-suggestion" className="font-heading text-lg font-bold text-pretty font-stretch-expanded">
              {service.name}
            </h3>
            <span className="shrink-0 font-heading text-lg font-bold tabular-nums font-stretch-expanded">{euro(format, service.priceCents)}</span>
          </div>
          {why(service) && <p className="text-pretty">{why(service)}</p>}
          <AboutService service={service} about={about[service.id]} />
        </section>
      )}

      <FormActions className="items-center">
        <Button type="button" variant="link" className="h-11 px-0 sm:mr-auto" onClick={onSeeAll}>
          {t("seeAll")}
        </Button>
        {service && (
          <Button type="button" size="lg" onClick={() => onContinue(service.id)}>
            {t("continueWith", { name: service.name })}
          </Button>
        )}
      </FormActions>
    </div>
  );
}

function Question<T extends string>({ name, options, value, onChange }: { name: "sport" | "goal" | "level"; options: readonly T[]; value?: T; onChange: (v: T) => void }) {
  const t = useTranslations("booking.guide");
  return (
    <fieldset className="flex flex-col gap-3 duration-300 ease-out animate-in fade-in-0 motion-reduce:animate-none">
      <legend className="mb-3 font-semibold">{t(`questions.${name}`)}</legend>
      <div className="grid gap-2 min-[400px]:grid-cols-2">
        {options.map((o) => (
          <Choice key={o} name={`guide-${name}`} value={o} checked={value === o} onChange={() => onChange(o)} className="min-h-12">
            {t(`${name}.${o}` as "sport.running")}
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}

function ServiceList({
  services,
  initial,
  about,
  onContinue,
}: {
  services: Service[];
  initial?: string;
  about: Record<string, About>;
  onContinue: (id: string) => void;
}) {
  const t = useTranslations("booking");
  const format = useFormatter();
  const [picked, setPicked] = useState(initial);
  const [error, setError] = useState(false);
  const ordered = serviceOrder(services);
  // The rest wait behind "Show more", unless the one picked is among them.
  const [all, setAll] = useState(ordered.findIndex((s) => s.id === initial) >= firstShown);
  const shown = all ? ordered : ordered.slice(0, firstShown);
  // Badges and one-line summaries exist for the catalog's services; a new one simply shows without them.
  const extra = (group: "badges" | "lines", id: string) => (t.has(`service.${group}.${id}`) ? t(`service.${group}.${id}`) : null);

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (picked) onContinue(picked);
        else setError(true);
      }}
    >
      <fieldset className="flex flex-col gap-3" aria-describedby={error ? "service-error" : undefined}>
        <legend className="sr-only">{t("service.heading")}</legend>
        {shown.map((s) => {
          const badge = extra("badges", s.id);
          const line = extra("lines", s.id);
          return (
            <div key={s.id} className="flex flex-col gap-2">
              <Choice name="service" value={s.id} checked={picked === s.id} onChange={setPicked} variant="card" className="items-start">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  {badge && (
                    <span className="flex items-start gap-1.5 font-mono text-xs tracking-wider text-primary uppercase">
                      <span aria-hidden className="mt-[5px] size-1.5 shrink-0 rounded-full bg-signal" />
                      {badge}
                    </span>
                  )}
                  <span className="font-semibold text-pretty">{s.name}</span>
                  {line && <span className="text-sm text-pretty text-muted-foreground">{line}</span>}
                  <span className="text-sm text-muted-foreground">{t("service.about", { count: s.durationMin })}</span>
                </span>
                <span className="shrink-0 font-heading text-lg font-bold tabular-nums font-stretch-expanded">
                  {euro(format, s.priceCents)}
                </span>
              </Choice>
              {/* The plain-words explanation opens under the one picked, so the list itself stays short. */}
              {picked === s.id && <AboutService service={s} about={about[s.id]} />}
            </div>
          );
        })}
        {!all && ordered.length > firstShown && (
          <Button type="button" variant="outline" className="h-11 self-start" onClick={() => setAll(true)}>
            {t("service.showMore", { count: ordered.length - firstShown })}
          </Button>
        )}
      </fieldset>
      {error && (
        <FieldError id="service-error" role="alert">
          {t("service.required")}
        </FieldError>
      )}
      <FormActions>
        <Button type="submit" size="lg">
          {t("continue")}
        </Button>
      </FormActions>
    </form>
  );
}
