# FlowLens — Product Document

## What it is

FlowLens is a one-page workflow bottleneck finder. It models any workflow as a row of steps, computes how overloaded each step is, names the bottleneck in one plain-English sentence, and ranks where automation pays back fastest.

The thesis: teams misdiagnose their own bottlenecks. The step that feels slow is often downstream of the real jam. And the step that jams is often not the step where automation pays back first, because judgment-heavy work resists automation while document-heavy work does not. FlowLens makes both visible with arithmetic anyone can check.

Prototype status: live at https://flowlens-sable.vercel.app. Seed data, client-side only, no backend, no accounts, no stored data. Built in Cursor/Grok Build from product specs, directed and diff-reviewed by Vish. Published Dec 26, 2026.

## Who it is for

- Operations and product leaders deciding where to hire, where to automate, and in what order.
- Anyone who owns a multi-step process (permits, onboarding, claims, support) and suspects the jam is not where people think it is.
- As a portfolio piece: it demonstrates product thinking about capacity, queueing intuition, automation ROI, and honest modeling, in one live demo.

## Features

### Visual flow

- Start-to-end diagram: Start node, one node per step connected by arrows, End node. Each node shows step name, utilization percentage, and a utilization bar. The bottleneck node is highlighted with a badge.
- Clicking a node scrolls to that step's detail card and highlights it briefly.
- Stacks vertically on mobile.

### Step model

- Seven inputs per step: name, items per week, minutes per item, people, cost per hour, automation scope (slider, labeled in plain English), one-time cost to automate.
- Inputs grouped on each card under "The work" and "Automation" to keep the page calm.
- Add a step after any card, remove any specific step, 2 to 8 steps. Rename steps inline.
- Utilization bar per card; over 100% turns red with a backlog-growth line. Annual cost shown per step.

### Verdict

- One sentence at the top naming the bottleneck, its utilization, and weekly backlog growth.
- Honest three-case language: over 100% is a bottleneck with a growing backlog; 85–100% is "tightest step, close to capacity, backlog not growing"; under 85% is headroom. The badge follows the same rule.

### Automation payback ranking

- Every step ranked by payback months, fastest first, with saving per year and one-time cost. Top row badged "Start here."
- Automation scope of zero shows payback as "—" and sorts last.

### Presets

- Government permits, Employee onboarding, Insurance claims. Buttons below the help section; active preset highlighted.
- Each preset is seeded so the bottleneck and the fastest payback are different steps, which is the insight the tool teaches.
- Switching presets resets edits. Reset restores the active preset.

### How this demo works

- Expandable inline section, collapsed by default, four headings: What it is, What you can do, Assumptions, Future scope.
- Build-your-own instructions included: rename, edit, add/remove steps, everything updates as you type.

## The math

- Capacity per week = people × 37.5 × 60 ÷ minutes per item.
- Utilization = items per week ÷ capacity.
- Annual cost = items per week × 52 × minutes per item ÷ 60 × cost per hour.
- Saving per year = annual cost × automation scope.
- Payback months = one-time automation cost ÷ (saving per year ÷ 12).

Assumptions, stated on the page: 37.5 productive hours per person-week; annual cost reflects work arriving, not work finished; automation scope is the user's estimate; wait time between steps, rework loops, and seasonality are deliberately not modeled.

## Testable use cases

1. Load: verdict reads "Review is the bottleneck at 166.7% utilization, and the backlog grows by about 20 items a week." Badge on Review in flow and card.
2. Onboarding preset: IT provisioning bottleneck at 133.3%, backlog about 6 a week; Offer & paperwork first in ranking at 6.0 months.
3. Claims preset: Assessment bottleneck at 168.9%, backlog about 98 a week; Intake first at 4.0 months; ranking order Intake, Coverage check, Assessment, Approval, Payment.
4. Set Review people to 4: headroom verdict, tightest step Review at 83.3%, no badge anywhere.
5. Set Review items to 42 and people to 3: 93.3% "tightest step, close to capacity" verdict with no backlog-growth claim.
6. Set any automation slider to 0: payback shows "—", step sorts last, saving $0.
7. Add step after Intake: new step appears second in flow and cards. Remove it: original order restored.
8. Rename a step: flow node, card, and ranked list all show the new name.
9. Edit, switch preset, switch back: edits gone, seed restored. Reset in onboarding restores onboarding, not permits.
10. Zero people or zero minutes: no crash, no NaN, utilization shows "—" or the no-capacity verdict.

## Product decisions

- Deterministic, transparent math. AI does not decide anything in v1; future AI features must show reasoning and allow override.
- One model for every workflow. Onboarding jams on handoffs in real life, but v1 uses the same capacity math everywhere rather than two half-explained models.
- Scope discipline: presets, sub-processes, image upload, and wait-time modeling were deliberately sequenced. V1 shipped the core loop first: see the jam, rank the automation, edit anything.
- Seed stories over seed realism: each preset's numbers are chosen so the bottleneck and best automation bet differ, teaching the distinction in seconds.

## Future scope

- Sub-processes within steps (for example, Review contains plan check, correction notice, resubmittal), so bottlenecks can be found inside a step.
- Upload a workflow image; with AI, read steps from a photo or screenshot of a process diagram.
- AI-estimated automation potential from sub-processes, reasoning shown, user can accept or override.
- Wait-time modeling between steps.
