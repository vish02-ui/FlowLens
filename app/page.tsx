"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";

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

type PresetId = "permits" | "onboarding" | "claims";

type Preset = {
  id: PresetId;
  label: string;
  steps: Step[];
};

const PERMIT_STEPS: Step[] = [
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

const ONBOARDING_STEPS: Step[] = [
  {
    id: 1,
    name: "Offer & paperwork",
    itemsPerWeek: 25,
    minutesPerItem: 45,
    people: 2,
    costPerHour: 38,
    automationScope: 0.65,
    automationCost: 12000,
  },
  {
    id: 2,
    name: "IT provisioning",
    itemsPerWeek: 25,
    minutesPerItem: 120,
    people: 1,
    costPerHour: 52,
    automationScope: 0.25,
    automationCost: 45000,
  },
  {
    id: 3,
    name: "Accounts & access",
    itemsPerWeek: 25,
    minutesPerItem: 40,
    people: 1,
    costPerHour: 48,
    automationScope: 0.5,
    automationCost: 18000,
  },
  {
    id: 4,
    name: "Training scheduling",
    itemsPerWeek: 22,
    minutesPerItem: 30,
    people: 1,
    costPerHour: 36,
    automationScope: 0.45,
    automationCost: 8000,
  },
  {
    id: 5,
    name: "First-week check-in",
    itemsPerWeek: 22,
    minutesPerItem: 25,
    people: 2,
    costPerHour: 44,
    automationScope: 0.1,
    automationCost: 6000,
  },
];

const CLAIMS_STEPS: Step[] = [
  {
    id: 1,
    name: "Intake",
    itemsPerWeek: 300,
    minutesPerItem: 15,
    people: 3,
    costPerHour: 32,
    automationScope: 0.6,
    automationCost: 25000,
  },
  {
    id: 2,
    name: "Coverage check",
    itemsPerWeek: 285,
    minutesPerItem: 20,
    people: 3,
    costPerHour: 40,
    automationScope: 0.45,
    automationCost: 45000,
  },
  {
    id: 3,
    name: "Assessment",
    itemsPerWeek: 240,
    minutesPerItem: 95,
    people: 6,
    costPerHour: 58,
    automationScope: 0.15,
    automationCost: 90000,
  },
  {
    id: 4,
    name: "Approval",
    itemsPerWeek: 210,
    minutesPerItem: 25,
    people: 3,
    costPerHour: 62,
    automationScope: 0.3,
    automationCost: 55000,
  },
  {
    id: 5,
    name: "Payment",
    itemsPerWeek: 195,
    minutesPerItem: 12,
    people: 2,
    costPerHour: 36,
    automationScope: 0.55,
    automationCost: 30000,
  },
];

const PRESETS: Preset[] = [
  { id: "permits", label: "Government permits", steps: PERMIT_STEPS },
  { id: "onboarding", label: "Employee onboarding", steps: ONBOARDING_STEPS },
  { id: "claims", label: "Insurance claims", steps: CLAIMS_STEPS },
];

const NEW_STEP_DEFAULTS: Omit<Step, "id" | "name"> = {
  itemsPerWeek: 40,
  minutesPerItem: 30,
  people: 1,
  costPerHour: 40,
  automationScope: 0.3,
  automationCost: 15000,
};

function cloneSeed(presetId: PresetId): Step[] {
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0];
  return preset.steps.map((step) => ({ ...step }));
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

  if (tightest.utilization <= 0.85) {
    return `The workflow has headroom. ${tightest.name} is the tightest step at ${formatPercent(tightest.utilization)} utilization.`;
  }

  if (!Number.isFinite(tightest.utilization)) {
    return `${tightest.name} is the bottleneck because it has no weekly capacity, and the backlog grows by about ${formatNumber(Math.round(tightest.itemsPerWeek))} items a week.`;
  }

  if (tightest.utilization > 1) {
    return `${tightest.name} is the bottleneck at ${formatPercent(tightest.utilization)} utilization, and the backlog grows by about ${formatNumber(Math.round(tightest.backlogGrowth))} items a week.`;
  }

  return `${tightest.name} is the tightest step at ${formatPercent(tightest.utilization)} utilization, close to capacity. The backlog is not growing, but there is little room for a busy week.`;
}

function automationLabel(scope: number): string {
  const percent = Math.round(scope * 100);
  if (percent === 0) return "None of this work is marked as automatable";
  return `About ${percent}% of this work could be automated`;
}

export default function Home() {
  const [presetId, setPresetId] = useState<PresetId>("permits");
  const [steps, setSteps] = useState<Step[]>(() => cloneSeed("permits"));
  const [nextId, setNextId] = useState(6);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const highlightTimer = useRef<number | null>(null);

  const computed = useMemo(() => steps.map(computeStep), [steps]);
  const bottleneck = tightestStep(computed);
  const hasBottleneck = bottleneck.utilization > 1;
  const ranked = useMemo(() => {
    return [...computed].sort((a, b) => {
      const aPayback = a.paybackMonths ?? Number.POSITIVE_INFINITY;
      const bPayback = b.paybackMonths ?? Number.POSITIVE_INFINITY;
      return aPayback - bPayback;
    });
  }, [computed]);

  useEffect(() => {
    return () => {
      if (highlightTimer.current !== null) {
        window.clearTimeout(highlightTimer.current);
      }
    };
  }, []);

  function updateStep(id: number, patch: Partial<Step>) {
    setSteps((current) =>
      current.map((step) => (step.id === id ? { ...step, ...patch } : step)),
    );
  }

  function loadPreset(nextPresetId: PresetId) {
    setPresetId(nextPresetId);
    setSteps(cloneSeed(nextPresetId));
    setNextId(6);
  }

  function reset() {
    setSteps(cloneSeed(presetId));
    setNextId(6);
  }

  function addStepAfter(id: number) {
    if (steps.length >= MAX_STEPS) return;
    setSteps((current) => {
      const index = current.findIndex((step) => step.id === id);
      if (index === -1) return current;
      const next = [...current];
      next.splice(index + 1, 0, {
        id: nextId,
        name: "New step",
        ...NEW_STEP_DEFAULTS,
      });
      return next;
    });
    setNextId((currentId) => currentId + 1);
  }

  function removeStep(id: number) {
    if (steps.length <= MIN_STEPS) return;
    setSteps((current) => current.filter((step) => step.id !== id));
  }

  function focusStep(id: number) {
    const card = document.getElementById(`step-card-${id}`);
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(id);
    if (highlightTimer.current !== null) {
      window.clearTimeout(highlightTimer.current);
    }
    highlightTimer.current = window.setTimeout(() => {
      setHighlightedId(null);
      highlightTimer.current = null;
    }, 2000);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          FlowLens
        </h1>
        <p className="max-w-2xl text-base text-muted">
          Find where your workflow jams, and where automation pays back first.
        </p>
      </header>

      <details className="rounded-xl border border-line bg-card px-5 py-4">
        <summary className="cursor-pointer text-base font-medium text-foreground">
          How this demo works
        </summary>
        <div className="mt-4 flex flex-col gap-5 text-sm leading-relaxed text-foreground">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">What it is</h3>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                FlowLens shows where a workflow jams and where automation pays
                back first.
              </li>
              <li>
                The demo starts with a government permit workflow: Intake,
                Review, Inspections, Issue, and Closeout. The preset buttons
                switch to employee onboarding and insurance claims. The same
                math works for any workflow.
              </li>
              <li>
                Each step compares how much work arrives each week with how much
                the team can finish. That share is called utilization.
              </li>
              <li>
                The step with the highest utilization over 100% is the
                bottleneck, where work piles up and the waiting pile grows every
                week.
              </li>
              <li>
                Volumes differ by step on purpose: some steps handle more items
                than others, and not every item reaches the end. For example,
                one permit needs several inspections, and not every application
                reaches issuance.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              What you can do
            </h3>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                Switch presets with the buttons to see the same math on
                different workflows. Switching resets any edits.
              </li>
              <li>
                Make it yours: rename any step and change any number to model
                your own workflow. Use “+ Add step after” on any card to insert
                a step and “Remove” to delete one, between 2 and 8 steps.
              </li>
              <li>
                Drag the automation slider on any step to estimate how much of
                its hands-on work automation could take away. The ranked list
                shows where automation pays back fastest.
              </li>
              <li>
                Try it: add people to the bottleneck step and watch the jam
                move.
              </li>
              <li>
                Everything on the page updates as you type. Reset restores the
                current preset.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">Assumptions</h3>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                Capacity assumes 37.5 productive hours per person per week.
              </li>
              <li>Annual cost reflects the work arriving at each step.</li>
              <li>
                Automation scope is your estimate of how much hands-on work
                automation could remove. The tool does not guess it for you.
              </li>
              <li>
                The model is deliberately simple: it does not account for wait
                time between steps, rework, or seasonal swings.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Future scope
            </h3>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                Sub-processes are a direction being explored: break each step
                into the smaller actions inside it, so the bottleneck can be
                found within a step, not just between steps. For example, Review
                contains plan check, correction notice, and resubmittal.
              </li>
              <li>
                Upload a workflow image is another direction being explored:
                with AI, read the steps from a photo or screenshot of an
                existing process diagram instead of typing them in.
              </li>
              <li>
                AI-estimated automation potential is also being explored: with
                AI, estimate each step's automation scope from its
                sub-processes, since data entry and document handling automate
                well while judgment calls do not, instead of asking the user to
                guess one number. The estimate would show its reasoning, so the
                user can accept or override it.
              </li>
              <li>
                Wait-time modeling is a direction being explored: show how long
                items sit between steps, not just how overloaded each step is.
              </li>
            </ul>
          </section>
        </div>
      </details>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Workflow presets">
        {PRESETS.map((preset) => {
          const active = preset.id === presetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset.id)}
              aria-pressed={active}
              className={
                active
                  ? "rounded-md bg-accent px-3 py-2 text-sm font-medium text-white"
                  : "rounded-md border border-line bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent"
              }
            >
              {preset.label}
            </button>
          );
        })}
      </div>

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

      <section aria-label="Workflow flow" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">The workflow</h2>
        <div className="flex flex-col items-stretch gap-2 rounded-xl border border-line bg-card p-4 md:flex-row md:flex-nowrap md:items-stretch md:justify-start md:overflow-x-auto">
          <FlowCap label="Start" />
          <FlowArrow />
          {computed.map((step, index) => {
            const isBottleneck = hasBottleneck && step.id === bottleneck.id;
            const overCapacity = step.utilization > 1;
            const barWidth = Number.isFinite(step.utilization)
              ? Math.min(step.utilization, 1) * 100
              : 100;

            return (
              <Fragment key={`${presetId}-${step.id}`}>
                <button
                  type="button"
                  onClick={() => focusStep(step.id)}
                  className={`flex w-full flex-col gap-2 rounded-xl border px-3 py-3 text-left transition-colors md:w-[118px] md:shrink-0 ${
                    isBottleneck
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-background text-foreground hover:border-accent"
                  }`}
                >
                  <span className="text-sm font-semibold leading-tight">
                    {step.name}
                  </span>
                  {isBottleneck ? (
                    <span className="w-fit rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-accent">
                      Bottleneck
                    </span>
                  ) : null}
                  <span
                    className={`text-sm ${
                      isBottleneck
                        ? "text-white"
                        : overCapacity
                          ? "text-danger"
                          : "text-muted"
                    }`}
                  >
                    {formatPercent(step.utilization)}
                  </span>
                  <span
                    className={`h-1.5 overflow-hidden rounded-full ${
                      isBottleneck ? "bg-white/30" : "bg-line"
                    }`}
                  >
                    <span
                      className={`block h-full rounded-full ${
                        isBottleneck
                          ? "bg-white"
                          : overCapacity
                            ? "bg-danger"
                            : "bg-accent"
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </span>
                </button>
                {index < computed.length - 1 ? <FlowArrow /> : null}
              </Fragment>
            );
          })}
          <FlowArrow />
          <FlowCap label="End" />
        </div>
      </section>

      <section aria-label="Step details" className="grid gap-5 md:grid-cols-2">
        {computed.map((step) => {
          const isBottleneck = hasBottleneck && step.id === bottleneck.id;
          const overCapacity = step.utilization > 1;
          const barWidth = Number.isFinite(step.utilization)
            ? Math.min(step.utilization, 1) * 100
            : 100;
          const highlighted = highlightedId === step.id;

          return (
            <article
              key={`${presetId}-${step.id}`}
              id={`step-card-${step.id}`}
              className={`flex flex-col gap-5 rounded-xl border bg-card p-5 transition-shadow ${
                highlighted
                  ? "border-accent ring-2 ring-accent"
                  : isBottleneck
                    ? "border-accent"
                    : "border-line"
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="flex min-h-6 items-center justify-between gap-3">
                  <span className="text-xs text-muted">Step name</span>
                  {isBottleneck ? (
                    <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-white">
                      Bottleneck
                    </span>
                  ) : null}
                </div>
                <label className="flex flex-col gap-1">
                  <input
                    aria-label="Step name"
                    className="w-full border-0 border-b border-line bg-transparent px-0 py-1 text-lg font-semibold text-foreground outline-none transition-colors focus:border-accent"
                    value={step.name}
                    onChange={(event) =>
                      updateStep(step.id, { name: event.target.value })
                    }
                  />
                </label>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <fieldset className="flex flex-col gap-3">
                  <legend className="text-sm font-medium text-foreground">
                    The work
                  </legend>
                  <NumberField
                    label="Items per week"
                    value={step.itemsPerWeek}
                    onChange={(itemsPerWeek) =>
                      updateStep(step.id, { itemsPerWeek })
                    }
                  />
                  <NumberField
                    label="Minutes per item"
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
                </fieldset>

                <fieldset className="flex flex-col gap-3">
                  <legend className="text-sm font-medium text-foreground">
                    Automation
                  </legend>
                  <label className="flex flex-col gap-2">
                    <span className="text-xs text-muted">
                      {automationLabel(step.automationScope)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={step.automationScope}
                      aria-label={`Automation scope for ${step.name}`}
                      onChange={(event) =>
                        updateStep(step.id, {
                          automationScope: parseNumber(event.target.value),
                        })
                      }
                      className="w-full accent-accent"
                    />
                  </label>
                  <NumberField
                    label="Cost to automate (one-time)"
                    value={step.automationCost}
                    min={0}
                    prefix="$"
                    onChange={(automationCost) =>
                      updateStep(step.id, { automationCost })
                    }
                  />
                  <NumberField
                    label="Cost per hour"
                    value={step.costPerHour}
                    min={0}
                    prefix="$"
                    onChange={(costPerHour) =>
                      updateStep(step.id, { costPerHour })
                    }
                  />
                </fieldset>
              </div>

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

              <p className="text-sm text-muted">
                Annual cost{" "}
                <span className="font-medium text-foreground">
                  {formatMoney(step.annualCost)}
                </span>
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addStepAfter(step.id)}
                  disabled={steps.length >= MAX_STEPS}
                  className="rounded-md border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + Add step after
                </button>
                <button
                  type="button"
                  onClick={() => removeStep(step.id)}
                  disabled={steps.length <= MIN_STEPS}
                  className="rounded-md border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </article>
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
            <span>Cost to automate (one-time)</span>
            <span>Payback</span>
          </div>
          <ol>
            {ranked.map((step, index) => (
              <li
                key={`${presetId}-${step.id}`}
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
                  <span className="text-muted sm:hidden">Cost to automate (one-time): </span>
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
        <p>
          Capacity assumes 37.5 productive hours per person per week. Annual
          cost reflects the work arriving at each step.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md border border-line bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent"
          >
            Reset
          </button>
        </div>
      </footer>
    </main>
  );
}

function FlowCap({ label }: { label: string }) {
  return (
    <div className="flex w-full items-center justify-center rounded-xl border border-line bg-background px-3 py-3 text-sm font-medium text-muted md:w-[72px] md:shrink-0">
      {label}
    </div>
  );
}

function FlowArrow() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center text-lg font-medium text-accent md:shrink-0"
    >
      <span className="md:hidden">↓</span>
      <span className="hidden md:inline">→</span>
    </div>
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
      <span className="text-xs text-muted">{label}</span>
      <span className="flex items-center border-b border-line bg-transparent focus-within:border-accent">
        {prefix ? (
          <span className="pr-1 text-sm text-muted">{prefix}</span>
        ) : null}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step="any"
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => onChange(parseNumber(event.target.value))}
          className="w-full bg-transparent px-0 py-1.5 text-sm text-foreground outline-none"
        />
      </span>
    </label>
  );
}
