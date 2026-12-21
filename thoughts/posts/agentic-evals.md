---
title: What agentic evals actually measure
type: note
deck: pass@1 asks whether the agent can do the job. pass@k asks whether it can discover a good solution. pass^k asks whether it can be trusted to do it consistently.
thesis: Evals separate a real improvement from luck or noise, then tell you what the next piece of work should be.
publishedAt: 2026-10-31
topics: [Agentic Engineering, Evals]
source: https://x.com/jimmerioles/status/2116371147013136830
---

Agentic engineering evals answer a simple question: is the system actually good at the job across a task set?

They separate a real improvement from luck or noise. They also help decide what the next piece of work should be.

## Three ways to measure an agent

- `pass@1`: can the agent do the job?
- `pass@k`: can the agent discover a good solution?
- `pass^k`: can the agent be trusted to do it consistently?

Use `pass@1` for a coding task where one correct solution matters, `pass@k` for exploration where one good attempt is enough, and `pass^k` for a customer-facing agent where consistency is the product.
