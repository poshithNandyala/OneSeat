# OneSeat · Many agents. One hold.

[Website](https://oneseat-poshith.vercel.app/) · [Source](https://github.com/poshithNandyala/OneSeat) · [Organizer planner](https://oneseat-poshith.vercel.app/#plan) · [Evidence](research/README.md)

## Short description

One request can tie up several appointments when AI agents reserve backups. OneSeat lets agents compare across participating websites while limiting each pass to one temporary hold. Its planner shows which switches can help more people get a spot.

## Why we built it

Imagine three bike repair appointments. Asha is flexible. Noor can only come at nine. If Asha’s agents reserve all three, nobody else can book. Even a one-hold limit leaves Noor waiting if Asha picks nine first. Our [interactive comparison](https://oneseat-poshith.vercel.app/#overview/play) lets anyone change the constraints and see which assignments actually work. The repair, camera and workshop examples run in the browser with sample data.

Our working cross-site example uses campus printing. Three students need posters before a symposium. Three shops each have one remaining slot. If the first students take the fastest pickups, the last student can miss the event even when a workable plan exists. A second problem arises when a reservation succeeds but its reply disappears. Trying the next shop can block capacity twice.

Campus printing has real constraints. [Purdue Biochemistry](https://ag.purdue.edu/department/biochem/resources/poster-printing.html) limits printing per student and session. [Clark University](https://www.clarku.edu/information-technology-services/poster-printing/) asks organizers to set deadlines based on event size. These are examples of policies. The institutions have no involvement in this demonstration. Our three shops, routes and passes are synthetic.

## What it does

Each shop publishes a network that the desk can load in the browser. A visitor can grant or decline each catalog read. OneSeat checks the returned terms, compares travel and setup times and shows the tradeoff for each presenter. Asha can arrive five minutes later and still make the session. That leaves North available for Noor. All three can attend in this example.

A plan creates no hold. A person reviews the exact slot, cost and duration. The shared event database enforces one live hold per pass and one pass per slot. In the coordination lab, deliberately lose the reply after the database commits, try a competing request and recover the original receipt.

An organizer can open a second example or import an anonymous CSV with up to 200 passes. The browser identifies which group has too few options and lets the organizer test where one additional seat would help. Imports and exports stay on the device. The reusable planner also accepts workshop seats. Developers can change the example, download the adapters and reproduce a comparison across 512 synthetic eligibility patterns. The demo runs a scripted model by default. Visitors can opt into direct inference with their own provider key.

## What we tested

- In all 512 small eligibility patterns, the planner matched the maximum possible attendance. First come did so in 417 patterns and fewest-options-first in 497. The counts describe this experiment only.
- We simulated workshop matching with 702 completed survey responses. A fewest-options-first baseline tied the exact solver for attendance across every time window. We have not measured an attendance change at a live event.
- Across 200 pairs of competing database requests, exactly one succeeded per pair.
- The scope is one participating program with an authoritative inventory pool. The demonstration assumes a trusted organizer and valid passes. No real printing, payments or external orders take place.

## Browser recording plan · 110 seconds

Use a new room with the default settings. Record your own explanation in English while operating the browser. The timing below is a rehearsal guide.

| Seconds | Action | Point to explain in your own words |
| --- | --- | --- |
| 0–12 | On the homepage select See how it works. Step through the three repair plans. | One person needs one appointment. How many other people get locked out when agents reserve backups? |
| 12–36 | Open Agent demo. Choose Check shops, approve each read and show Agent log. | Each shop publishes its own network. A visitor controls each external read. Mention guided mode. |
| 36–52 | Show the answer and open Coordination lab. Expand the arrival table. | Asha arrives at 4:40 instead of 4:35. Noor now has a route. A plan reserves nothing. |
| 52–63 | Delay South by 11 minutes. Restore South. | When a real constraint rules out a route, the count falls back to two. |
| 63–91 | Prepare requests, approve South, try North, then recover South. | Even if the first reply disappears, the second request cannot block another slot. Show the receipt. |
| 91–105 | Open the Event planner. Add a seat at Studio B. | A different event can use its own data privately. Show exactly which shortage a seventh seat fixes. |
| 105–110 | Return to the homepage. | Agents can compare freely while a shared program limits how much one pass can hold. |

## Release checklist

- [ ] Confirm team eligibility and registration. Review the [official rules](https://cognizant-agenticweb.devpost.com/rules) and the [specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) applicable at the opening of the challenge.
- [x] Publish the source with licenses and runtime attribution.
- [ ] Document which components were built during the competition.
- [x] Deploy the four public origins. Run the official scripted checks, open a fresh browser and recover a lost reply.
- [ ] Verify real provider acceptance on the hosted page and keep access free through judging.
- [ ] Collect independent evidence of the problem. Ask a campus organizer for anonymized counts of unclaimed or duplicate holds and missed deadlines. Measure whether a voluntary switch would help, with no personal data in the submission. Do not imply deployment or adoption without evidence.
- [ ] Record the entrant’s own explanation and browser footage under two minutes. Use only authorized visuals, brands and audio. Publish on YouTube and verify public access.
- [ ] Submit the public homepage URL, description, video link, at least one screenshot, and links to the reusable components. If using Otari, include account email and genuine feedback in the appropriate Devpost fields only.
- [ ] Confirm the deadline on [Devpost](https://cognizant-agenticweb.devpost.com/) before submission. The supplied rules list 11 January 2027 at 9:30 pm IST.

