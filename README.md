# FlowLens

**Live demo:** https://flowlens-sable.vercel.app

Find where your workflow jams, and where automation pays back first.

FlowLens is a one-page workflow bottleneck finder. It shows a workflow as a start-to-end flow, computes how overloaded each step is, names the bottleneck in plain English, and ranks where automation pays back fastest. Every number is editable, and everything recomputes as you type.

## Why

Teams usually blame the step that feels slow. That step is often just downstream of the real jam, starved or flooded by it. FlowLens defines the bottleneck precisely: the step where work arrives faster than the team can finish it. It also separates two decisions that are often conflated: fixing the jam, and getting the fastest return on automation. They are frequently different steps.

## How it works

Each step has seven inputs: items per week, minutes per item, people, cost per hour, automation scope (the share of hands-on work automation could remove), and the one-time cost to automate.

The math is deterministic and shown on the page, not a black box:

- Capacity per week = people × 37.5 productive hours × 60 ÷ minutes per item
- Utilization = items per week ÷ capacity. Over 100%, the backlog grows every week.
- Annual cost = items per week × 52 × minutes per item ÷ 60 × cost per hour
- Saving per year = annual cost × automation scope
- Payback = one-time automation cost ÷ (saving per year ÷ 12)

The step with the highest utilization over 100% is the bottleneck. Steps are ranked by payback, fastest first.

## Presets

Three seeded workflows, same math, different stories:

- **Government permits** (Intake, Review, Inspections, Issue, Closeout): Review jams at 167% utilization; Inspections pays back first at 2.8 months.
- **Employee onboarding**: IT provisioning jams at 133%; Offer & paperwork pays back first at 6.0 months. The jam is people, the quick win is paper.
- **Insurance claims**: Assessment jams at 169%; Intake pays back first at 4.0 months. Automate the front door, hire for the judgment.

Or build your own: rename any step, change any number, add or remove steps (2 to 8). Switching presets resets edits.

## Product decisions

- **Transparent math over AI guessing.** Automation scope is the user's estimate, entered on a slider. The tool computes; it does not pretend to know your process.
- **Honest language.** A step between 85% and 100% is "tightest, close to capacity," not a bottleneck, and the page never claims a backlog grows when it does not.
- **Assumptions stated on the page.** 37.5 productive hours per person-week; annual cost reflects work arriving; wait time, rework, and seasonality are deliberately not modeled.
- **One page, no accounts, no backend.** Client-side only, so the demo works instantly and nothing is stored.

## Future scope

Directions being explored, not promises:

- Sub-processes: break each step into the actions inside it, so the bottleneck can be found within a step.
- Upload a workflow image: with AI, read steps from a photo or screenshot of a process diagram.
- AI-estimated automation potential from sub-processes, with reasoning shown so the user can accept or override it.
- Wait-time modeling between steps.

## Run locally

```bash
npm install
npm run dev
```

Built with Next.js, TypeScript, and Tailwind. Directed and diff-reviewed by Vish; code written with Cursor/Grok Build from product specs, with assumptions reviewed before merging.
