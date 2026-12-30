# What the evidence supports

## How much does the matching rule change?

[Researchers at UMass Amherst](https://arxiv.org/abs/2502.10592) collected student preferences for university course allocation. Their [anonymized public dataset](https://github.com/Fair-and-Explainable-Decision-Making/course-allocation-data/tree/2c1143e1b737aafeebb751f6e2f9bf3815998beb) includes weekday availability. We use it to test a narrower hypothetical question. Given a workshop repeated once each weekday, how many people could attend one session?

The source file at the pinned revision contains 702 rows with Finished set to 1. The script reads only completion and the 11 weekday-availability fields for the calculation. We count a checked day as acceptable. A blank provides no evidence of availability, so the simulation treats it as unavailable. We split rows in their published order into seven groups by row index modulo seven. Each group has 100 or 101 responses and five sessions of 20 seats each. These capacity limits and groups are invented for the simulation.

Each time window is a separate alternative event, so rows across time windows must never be summed as different people. All acceptable days tie. For first come, responses are taken in file order within each group. The second baseline sorts passes by number of choices using stable ties. We run all 120 weekday orders as tie-breakers for both baselines. We measure possible assignments, with no assumption that a person would attend.

| Time window | People with an available day | First come range | First come mean | Fewest options mean | OneSeat |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before 9 am | 167 | 167–167 | 167 | 167 | 167 |
| 9–10 am | 353 | 351–353 | 352.3 | 353 | 353 |
| 10–11 am | 581 | 575–581 | 578.48 | 581 | 581 |
| 11 am–noon | 660 | 650–660 | 656.1 | 660 | 660 |
| Noon–1 pm | 639 | 630–639 | 636.12 | 639 | 639 |
| 1–2 pm | 640 | 628–640 | 636 | 640 | 640 |
| 2–3 pm | 669 | 649–669 | 663.2 | 669 | 669 |
| 3–4 pm | 639 | 625–639 | 634.6 | 639 | 639 |
| 4–5 pm | 535 | 530–535 | 533.4 | 535 | 535 |
| 5–6 pm | 328 | 327–328 | 327.6 | 328 | 328 |
| After 6 pm | 186 | 186–186 | 186 | 186 | 186 |

**The fewest-options rule tied the exact planner on attendance throughout this simulation.** In the 2–3 pm case, both placed all 669 people with an available day. First come averaged 663.2. It also reached 669 with a favorable order. The evidence supports testing simple baselines and explaining capacity. It does not measure actual no-shows, savings, willingness to switch or real extra attendees.

Reproduce from the project root with `python research/survey.py` and Node 24. Python uses only its standard library. It streams availability indicators to the planner and saves only the [aggregate results](../evidence/workshop-simulation.json). The survey authors and institutions have no affiliation with OneSeat.

## After people have chosen

Once people have taken places, changing the queue order is too late. In each of 11 workshop simulations, we started with each first-come result and asked what could still change if some holders were willing to move. Try the [interactive results](https://oneseat-poshith.vercel.app/#overview/evidence).

![Voluntary switch simulation](../evidence/evidence.png)

For each of the 120 weekday orders, we tested 20 repeatable draws of which original holders could move. Every holder gets a pseudorandom value between 0 and 100. A value below the chosen threshold means the holder can switch to any acceptable day. Everyone else keeps the original day. We reused the same draws across settings, windows and weekday orders. Each setting therefore has 2,400 combinations of order and draw, all based on the same 702 responses. This is a sensitivity analysis. The survey did not ask people to volunteer.

We call [findOpening](../sdk/event.js) until it cannot find another match. Existing participants retain a place. An opening can involve one switch or several. Each step in the chain requires consent in practice. The fixed set covers the original nonvolunteers. Newly placed passes have no prior commitment and can change in the draft.

### All hours at a 10% chance of volunteering

Each row is a separate possible event using the same participants. An extra placement is one additional person with a feasible assignment. The final column counts runs that gained no placements. Do not add the rows together.

| Window | Mean extra placements | No gain out of 2,400 |
| --- | ---: | ---: |
| Before 9 am | 0 | 2,400 |
| 9–10 am | 0.56 | 1,326 |
| 10–11 am | 2.32 | 254 |
| 11 am–noon | 3.72 | 90 |
| Noon–1 pm | 2.73 | 566 |
| 1–2 pm | 3.66 | 566 |
| 2–3 pm | 5.52 | 96 |
| 3–4 pm | 4.24 | 94 |
| 4–5 pm | 1.41 | 656 |
| 5–6 pm | 0.39 | 1,464 |
| After 6 pm | 0 | 2,400 |

### The busiest window, 2–3 pm

We chose this window for the initial view because it had the most eligible respondents and the largest mean shortfall. Select another hour in the chart to see how the conclusion changes.

| Assumed chance of volunteering | Mean placements | Mean extra placements | Range of extra placements |
| ---: | ---: | ---: | ---: |
| 0% | 663.20 | 0.00 | 0–0 |
| 1% | 664.54 | 1.34 | 0–9 |
| 5% | 667.61 | 4.41 | 0–20 |
| 10% | 668.72 | 5.52 | 0–20 |
| 25% | 669.00 | 5.80 | 0–20 |
| 50% | 669.00 | 5.80 | 0–20 |
| 100% | 669.00 | 5.80 | 0–20 |

Each row uses the same inventory and the same eligible group of 669. The 2–3 pm case is an illustration of a busy window. When first come already fit everyone, there was nothing to recover. Different schedules, tie orders or willingness can produce different outcomes. At the 10% setting the mean rose from 663.2 to 668.72 out of 669 eligible participants. See the [simulation script](simulate.mjs) and [aggregate results](../evidence/workshop-simulation.json).

## What we learned from existing projects

| Source | Lesson we put into the project | Where to check |
| --- | --- | --- |
| [Cal.com slot reservation](https://cal.com/docs/api-reference/v2/slots/reserve-a-slot) and [a reported confirmation conflict](https://github.com/calcom/cal.diy/issues/29958) | Define the lifetime of temporary capacity and check conflicts again at the decision. An issue report is evidence of a failure scenario, not a claim about a current release. | [Ledger](../service/ledger.mjs) and [200 two-request races](../test/core.test.mjs) |
| [Temporal activities](https://docs.temporal.io/activity-definition#idempotency) | Treat a lost response as an uncertain outcome. An exact retry needs a durable operation ID. A new operation for the same pass also needs a database constraint. | [Lost response lab](https://oneseat-poshith.vercel.app/#lab) |
| [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) | Pause before committing and recover by reference after an interruption. | [Browser recovery](../desk/client.js) and [public browser tests](../test/browser.mjs) |
| [Google OR-Tools assignment examples](https://developers.google.com/optimization/assignment/assignment_example) | Separate eligibility, capacity and cost. For larger groups use a polynomial assignment algorithm and keep exhaustive search as a small reference. | [Independent JavaScript solver](../sdk/event.js) and [tests](../test/event.test.mjs) |

These projects informed engineering choices. The packaged browser runtime is from [Cognizant](../kit/UPSTREAM.md). OneSeat implements its own planner, application and database logic.

## Where the rule applies

[MACCLab’s membership rules](https://macc.smartcatalogiq.com/en/2026-2027/macclab-member-handbook-2026-2027/reservations) include an exception to its one-machine rule for multi-step work. That matters. Passes should group alternatives that fulfill a single need. Booking a cutter and then a press can be legitimate. OneSeat models a single round of substitutes, not dependencies between jobs. [Purdue](https://ag.purdue.edu/department/biochem/resources/poster-printing.html) and [Clark](https://www.clarku.edu/information-technology-services/poster-printing/) illustrate real constraints on printing. No organizer interviews, partnerships or field pilot have been completed.

## Model evaluation

In development, Llama 3 first interpreted a feasibility question as a request for saved preferences. We clarified the instructions. Later, it chose one provider for a general workshop question. The local routing schema now allows a single hub only when it is named. The [nine-case rerun](../evidence/llama3-local.json) selected the expected route across all four programs with 16 consented catalog reads and zero hold attempts. These examples were reused during tuning. Performance on other questions is unknown. The public guided path uses a script. The local model chooses a bounded read plan and never acquires write access. The real hosted-provider conformance check remains open.
