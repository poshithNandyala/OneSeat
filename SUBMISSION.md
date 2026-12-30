# OneSeat · Limited resources. More people served.

[Website](https://oneseat-poshith.vercel.app/) · [Source](https://github.com/poshithNandyala/OneSeat) · [Organizer planner](https://oneseat-poshith.vercel.app/#plan) · [Evidence](research/README.md)

## Short description

OneSeat coordinates scarce resources across participating websites. Browser agents compare offers, find workable assignments for a group and flag voluntary switches that let another person participate. People decide what to hold. The shared service enforces those decisions even when requests collide or a response goes missing.

## Why we built it

An agent can make the best choice for its user and still waste capacity. Asha can attend any repair appointment. Noor can only make 09:00. If Asha takes that time, the 14:00 slot might sit empty while Noor waits. Limiting each person to one hold still leaves the problem. What if the system could show Asha the tradeoff and let her decide whether to help?

This pattern also appears when only one available camera can shoot in 4K, only one workshop accepts beginners, or only one pickup time lets a presenter reach an event on time. We built one coordination system for all four cases.

## What it does

Open [bike repairs](https://oneseat-poshith.vercel.app/?program=repairs#desk), [equipment](https://oneseat-poshith.vercel.app/?program=equipment#desk), [workshops](https://oneseat-poshith.vercel.app/?program=workshops#desk) or [printing](https://oneseat-poshith.vercel.app/?program=poster#desk). A desk and three participating hubs each publish an agent network. With permission, the desk loads each provider’s network in the browser, checks its public terms and compares feasible assignments. The guided model uses a script for repeatability. The browser runtime, cross-site reads and database operations run on every program. A visitor can opt into inference with a provider key.

Try the first choice in repairs. Asha can approve a move to 14:00, freeing 09:00 for Noor. OneSeat rechecks that the switch still helps and commits both changes together, keeping the original expiry. Asha can also decline. Noor reviews her own hold separately. No model gets a write tool.

The [coordination lab](https://oneseat-poshith.vercel.app/#lab/recovery) lets you lose a reply after the database commits. Submit a competing request, then recover the original receipt. The service enforces one active hold per pass and per unit.

Organizers can use the [capacity planner](https://oneseat-poshith.vercel.app/#plan) with their own anonymous list of up to 200 passes. They can mark current choices and fix assignments for people who cannot move. It identifies which options are oversubscribed, finds chains of voluntary changes, respects protected assignments in the draft and tests where adding one unit could help. Data stays in the tab and the draft creates no bookings. The [developer kit](https://oneseat-poshith.vercel.app/#kit) shares the planners, resource adapters and reproducible tests.

## What we built for the challenge

The [OneSeat desk](desk/), [three hubs](partner/), [agent definitions](build.mjs) and [resource adapters](adapters/) connect four websites. The [matching library](sdk/), [transaction service](service/ledger.mjs) and [browser tests](test/browser.mjs) handle the decisions a model should leave to people and the checks that must still hold when two people act at once. We also built the [workshop experiment](research/README.md) so others can reproduce the results and test different assumptions.

Cognizant supplies the [browser runtime, templates and build tools](kit/UPSTREAM.md). Inspect the deployed [manifest](https://oneseat-poshith.vercel.app/agent-manifest.json), [network](https://oneseat-poshith.vercel.app/one_seat.network.json) and [runtime](https://oneseat-poshith.vercel.app/runtime/index.js). All three hubs are project sites. The shared database assumes participating providers use the same organizer.

## What we tested

- In all 512 small eligibility patterns, the planner matched the maximum possible attendance. First come did so in 417 patterns and fewest-options-first in 497. The counts describe this experiment only.
- We simulated workshop matching with 702 completed survey responses. A fewest-options-first baseline tied the exact solver for attendance across every time window. In a [separate simulation](https://oneseat-poshith.vercel.app/#overview/evidence) starting *after* first-come allocation in the 2–3 pm window, assuming a 10% chance that a holder could switch produced 5.52 extra matches on average across 2,400 combinations. 96 of those runs gained zero. Two other time windows gained nothing at any tested willingness level. We have not measured actual willingness or attendance at a live event.
- Across 200 pairs of competing database requests, exactly one succeeded per pair. In a separate [browser test](test/browser.mjs), the service accepted a hold but the reply was lost. We then interrupted both inventory reads. After reconnecting, the browser recovered the original receipt with just one hold request sent.
- All four sites are part of this project. Each program uses its own pool of sample inventory. The demonstration assumes a trusted organizer and valid passes. No third-party bookings, payments or external orders take place.

## Browser recording plan · 110 seconds

Use a new room with the default settings. Record your own explanation in English while operating the browser. The timing below is a rehearsal guide.

| Seconds | Action | Point to explain in your own words |
| --- | --- | --- |
| 0–12 | Choose the bicycle illustration and select Play the example. Let the three stages play. | Asha can take any time. Noor needs nine. One hold each can still leave someone out. |
| 12–33 | Launch the repair network. Choose Check sites. Grant each read and show the Agent log. | Explain the guided model, three published networks and read permissions. |
| 33–59 | As Asha, review North Hub and hold it. Review the switch and approve. Choose View as Noor. | Two people fit before the move and three after. The original timer stays. Noor makes her own decision. |
| 59–72 | Show Equipment, the available cameras and the group pick. | The same code can free the only 4K camera for someone who needs it. |
| 72–89 | Show the workshop chart. Compare the 2–3 pm result with before 9 am, then show Capacity planner. | Say that these are simulated assignments using published availability. Some schedules already work. |
| 89–106 | In a fresh program room, open the lab. Prepare both requests. Approve South, try North and recover South. | A lost reply still leaves one recorded commitment. |
| 106–110 | Show the developer kit. | Other sites can reuse the planners and adapters. |

## Release checklist

- [ ] Confirm team eligibility and registration. Review the [official rules](https://cognizant-agenticweb.devpost.com/rules) and the [specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) applicable at the opening of the challenge.
- [x] Publish the source with licenses and runtime attribution.
- [x] Document which components were built during the competition and credit the upstream runtime.
- [x] Deploy the four public origins. Run the official scripted checks, open a fresh browser and recover a lost reply.
- [ ] Verify real provider acceptance on the hosted page and keep access free through judging.
- [ ] Collect independent evidence of the problem. Measure whether people would accept voluntary switches, with no personal data in the submission. Do not imply deployment or adoption without evidence.
- [ ] Record the entrant’s own explanation and browser footage under two minutes. Use only authorized visuals, brands and audio. Publish on YouTube and verify public access.
- [ ] Submit the public homepage URL, description, video link, at least one screenshot, and links to the reusable components. If using Otari, include account email and genuine feedback in the appropriate Devpost fields only.
- [ ] Confirm the deadline on [Devpost](https://cognizant-agenticweb.devpost.com/) before submission. The supplied rules list 11 January 2027 at 9:30 pm IST.
