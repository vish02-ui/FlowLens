"use client";

import { Fragment, useMemo, useState } from "react";

type Step = {
  id: number;
  name: string;
  itemsPerWeek: number;
  minutesPerItem: number;
  people: number;
  costPerHour: number;
  automationScope: number;
  automationCost: number;
};

type ComputedStep = Step & {
  capacityPerWeek: number;
  utilization: number;
  annualCost: number;
  savingPerYear: number;
  paybackMonths: number | null;
  backlogGrowth: number;
};

const MIN_STEPS = 2;
const MAX_STEPS = 8;
const HOURS_PER_PERSON_WEEK = 37.5;

const SEED_STEPS: Step[] = [
  {
    id: 1,
    name: "Intake",
    itemsPerWeek: 50,
    minutesPerItem: 18,
    people: 2,
    costPerHour: 36,
    automationScope: 0.35,
    automationCost: 15000,
  },
  {
    id: 2,
    name: "Review",
    itemsPerWeek: 50,
    minutesPerItem: 150,
    people: 2,
    costPerHour: 65,
    automationScope: 0.2,
    automationCost: 72000,
  },
  {
    id: 3,
    name: "Inspections",
    itemsPerWeek: 72,
    minutesPerItem: 80,
    people: 4,
    costPerHour: 48,
    automationScope: 0.4,
    automationCost: 22000,
  },
  {
    id: 4,
    name: "Issue",
    itemsPerWeek: 44,
    minutesPerItem: 22,
    people: 1,
    costPerHour: 40,
    automationScope: 0.55,
    automationCost: 14000,
  },
  {
    id: 5,
    name: "Closeout",
    itemsPerWeek: 40,
    minutesPerItem: 16,
    people: 1,
    costPerHour: 34,
    automationScope: 0.3,
    automationCost: 9000,
  },
];

const NEW_STEP_DEFAULTS: Omit<Step, "id" | "name"> = {
  itemsPerWeek: 40,
  minutesPerItem: 30,
  people: 1,
  costPerHour: 40,
  automationScope: 0.3,
  automationCost: 15000,
};

function cloneSeed(): Step[] {
  return SEED_STEPS.map((step) => ({ ...step }));
}

function computeStep(step: Step): ComputedStep {
  const minutes = step.minutesPerItem > 0 ? step.minutesPerItem : 0;
  const capacityPerWeek =
    minutes === 0 ? 0 : (step.people * HOURS_PER_PERSON_WEEK * 60) / minutes;
  const utilization =
    capacityPerWeek === 0
      ? step.itemsPerWeek > 0
        ? Number.POSITIVE_INFINITY
        : 0
      : step.itemsPerWeek / capacityPerWeek;
  const annualCost =
    (step.itemsPerWeek * 52 * step.minutesPerItem * step.costPerHour) / 60;
  const savingPerYear = annualCost * step.automationScope;
  const paybackMonths =
    step.automationScope === 0 || savingPerYear === 0
      ? null
      : step.automationCost / (savingPerYear / 12);
  const backlogGrowth = step.itemsPerWeek - capacityPerWeek;

  return {
    ...step,
    capacityPerWeek,
    utilization,
    annualCost,
    savingPerYear,
    paybackMonths,
    backlogGrowth,
  };
}

function formatNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(utilization: number): string {
  if (!Number.isFinite(utilization)) return "—";
  return `${formatNumber(utilization * 100, 1)}%`;
}

function formatPayback(months: number | null): string {
  if (months === null || !Number.isFinite(months)) return "—";
  return `${formatNumber(months, 1)} months`;
}

function parseNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function tightestStep(steps: ComputedStep[]): ComputedStep {
  return steps.reduce((best, step) =>
    step.utilization > best.utilization ? step : best,
  );
}

function verdictSentence(steps: ComputedStep[]): string {
  const tightest = tightestStep(steps);
  const overThreshold = steps.some((step) => step.utilization > 0.85);

  if (!overThreshold) {
    return `The workflow has headroom. ${tightest.name} is the tightest step at ${formatPercent(tightest.utilization)} utilization.`;
  }

  if (!Number.isFinite(tightest.utilization)) {
    return `${tightest.name} is the bottleneck because it has no weekly capacity, and the backlog grows by about ${formatNumber(Math.round(tightest.itemsPerWeek))} items a week.`;
  }

  const backlog = Math.round(tightest.backlogGrowth);
  if (tightest.utilization > 1) {
    return `${tightest.name} is the bottleneck at ${formatPercent(tightest.utilization)} utilization, and the backlog grows by about ${formatNumber(backlog)} items a week.`;
  }

  return `${tightest.name} is the bottleneck at ${formatPercent(tightest.utilization)} utilization, and the backlog grows by about ${formatNumber(Math.max(backlog, 0))} items a week.`;
}

export default function Home() {
  const [steps, setSteps] = useState<Step[]>(cloneSeed);
  const [nextId, setNextId] = useState(6);

  const computed = useMemo(() => steps.map(computeStep), [steps]);
  const bottleneck = tightestStep(computed);
  const hasBottleneck = computed.some((step) => step.utilization > 0.85);
  const ranked = useMemo(() => {
    return [...computed].sort((a, b) => {
      const aPayback = a.paybackMonths ?? Number.POSITIVE_INFINITY;
      const bPayback = b.paybackMonths ?? Number.POSITIVE_INFINITY;
      return aPayback - bPayback;
    });
  }, [computed]);

  function updateStep(id: number, patch: Partial<Step>) {
    setSteps((current) =>
      current.map((step) => (step.id === id ? { ...step, ...patch } : step)),
    );
  }

  function reset() {
    setSteps(cloneSeed());
    setNextId(6);
  }

  function addStep() {
    if (steps.length >= MAX_STEPS) return;
    setSteps((current) => [
      ...current,
      { id: nextId, name: "New step", ...NEW_STEP_DEFAULTS },
    ]);
    setNextId((id) => id + 1);
  }

  function removeStep() {
    if (steps.length <= MIN_STEPS) return;
    setSteps((current) => current.slice(0, -1));
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          FlowLens
        </h1>
        <p className="max-w-2xl text-base text-muted">
          Find where your workflow jams, and where automation pays back first.
        </p>
      </header>

      <section
        aria-live="polite"
        className={`rounded-xl border px-5 py-4 text-base leading-relaxed ${
          hasBottleneck
            ? "border-accent bg-accent-soft text-foreground"
            : "border-line bg-card text-foreground"
        }`}
      >
        {verdictSentence(computed)}
      </section>

      <section
        aria-label="Workflow steps"
        className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-2 lg:overflow-x-auto lg:pb-2"
      >
        {computed.map((step, index) => {
          const isBottleneck = hasBottleneck && step.id === bottleneck.id;
          const overCapacity = step.utilization > 1;
          const barWidth = Number.isFinite(step.utilization)
            ? Math.min(step.utilization, 1) * 100
            : 100;

          return (
            <Fragment key={step.id}>
              <article
                className={`flex w-full flex-col gap-4 rounded-xl border bg-card p-3 shadow-none lg:min-w-[196px] lg:flex-1 lg:p-4 ${
                  isBottleneck ? "border-2 border-accent" : "border-line"
                }`}
              >
                <div className="flex min-h-6 items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
                    Step
                  </span>
                  {isBottleneck ? (
                    <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-white">
                      Bottleneck
                    </span>
                  ) : null}
                </div>
                <label className="flex flex-col gap-1">
                  <input
                    aria-label="Step name"
                    className="w-full rounded-md border border-line bg-white px-2 py-1.5 text-base font-semibold text-foreground outline-none transition-colors focus:border-accent"
                    value={step.name}
                    onChange={(event) =>
                      updateStep(step.id, { name: event.target.value })
                    }
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <NumberField
                    label="Items/week"
                    value={step.itemsPerWeek}
                    onChange={(itemsPerWeek) => updateStep(step.id, { itemsPerWeek })}
                  />
                  <NumberField
                    label="Min/item"
                    value={step.minutesPerItem}
                    min={0}
                    onChange={(minutesPerItem) =>
                      updateStep(step.id, { minutesPerItem })
                    }
                  />
                  <NumberField
                    label="People"
                    value={step.people}
                    min={0}
                    onChange={(people) => updateStep(step.id, { people })}
                  />
                  <NumberField
                    label="$/hour"
                    value={step.costPerHour}
                    min={0}
                    prefix="$"
                    onChange={(costPerHour) => updateStep(step.id, { costPerHour })}
                  />
                </div>

                <label className="flex flex-col gap-1">
                  <span className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted">
                    Automation scope
                    <span className="normal-case tracking-normal text-foreground">
                      {formatNumber(step.automationScope, 2)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={step.automationScope}
                    onChange={(event) =>
                      updateStep(step.id, {
                        automationScope: parseNumber(event.target.value),
                      })
                    }
                    className="w-full accent-accent"
                  />
                </label>

                <NumberField
                  label="Automation cost"
                  value={step.automationCost}
                  min={0}
                  prefix="$"
                  onChange={(automationCost) =>
                    updateStep(step.id, { automationCost })
                  }
                />

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">Utilization</span>
                    <span
                      className={`font-medium ${overCapacity ? "text-danger" : "text-foreground"}`}
                    >
                      {formatPercent(step.utilization)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ${
                        overCapacity ? "bg-danger" : "bg-accent"
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  {overCapacity ? (
                    <p className="text-sm text-danger">
                      Backlog grows by about{" "}
                      {formatNumber(Math.round(step.backlogGrowth))} items a week.
                    </p>
                  ) : null}
                </div>

                <p className="mt-auto text-sm text-muted">
                  Annual cost{" "}
                  <span className="font-medium text-foreground">
                    {formatMoney(step.annualCost)}
                  </span>
                </p>
              </article>

              {index < computed.length - 1 ? (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center text-lg font-medium text-accent lg:w-4 lg:shrink-0"
                >
                  <span className="lg:hidden">↓</span>
                  <span className="hidden lg:inline">→</span>
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          Automation payback
        </h2>
        <div className="overflow-hidden rounded-xl border border-line bg-card">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] gap-3 border-b border-line px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted sm:grid">
            <span>Step</span>
            <span>Saving / year</span>
            <span>One-time cost</span>
            <span>Payback</span>
          </div>
          <ol>
            {ranked.map((step, index) => (
              <li
                key={step.id}
                className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] sm:items-center sm:gap-3"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{step.name}</span>
                  {index === 0 ? (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-white">
                      Start here
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-foreground">
                  <span className="text-muted sm:hidden">Saving / year: </span>
                  {formatMoney(step.savingPerYear)}
                </p>
                <p className="text-sm text-foreground">
                  <span className="text-muted sm:hidden">One-time cost: </span>
                  {formatMoney(step.automationCost)}
                </p>
                <p className="text-sm text-foreground">
                  <span className="text-muted sm:hidden">Payback: </span>
                  {formatPayback(step.paybackMonths)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="mt-auto flex flex-col gap-4 border-t border-line pt-5 text-sm text-muted">
        <p>Capacity assumes 37.5 productive hours per person per week.</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md border border-line bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={addStep}
            disabled={steps.length >= MAX_STEPS}
            className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add step
          </button>
          <button
            type="button"
            onClick={removeStep}
            disabled={steps.length <= MIN_STEPS}
            className="rounded-md border border-line bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Remove step
          </button>
        </div>
      </footer>
    </main>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  prefix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  prefix?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="whitespace-nowrap text-[11px] font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      <span className="flex items-center rounded-md border border-line bg-white focus-within:border-accent">
        {prefix ? (
          <span className="pl-2 text-sm text-muted">{prefix}</span>
        ) : null}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step="any"
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => onChange(parseNumber(event.target.value))}
          className="w-full bg-transparent px-2 py-1.5 text-sm text-foreground outline-none"
        />
      </span>
    </label>
  );
}
