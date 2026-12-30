# OneSeat

[**Open the website**](https://oneseat-poshith.vercel.app/) · [Interactive comparison](https://oneseat-poshith.vercel.app/#overview/play) · [Browser agents](https://oneseat-poshith.vercel.app/#desk) · [Switch simulation](https://oneseat-poshith.vercel.app/#overview/evidence) · [Recovery test](https://oneseat-poshith.vercel.app/#lab/recovery) · [Plan capacity](https://oneseat-poshith.vercel.app/#plan) · [Developer kit](https://oneseat-poshith.vercel.app/#kit)

[![Verify OneSeat](https://github.com/poshithNandyala/OneSeat/actions/workflows/verify.yml/badge.svg)](https://github.com/poshithNandyala/OneSeat/actions/workflows/verify.yml)


**Limited resources. More people served.**

When agents compete for scarce resources across websites, each one can choose well for its user and still leave someone stranded. OneSeat lets participating providers pool capacity. Browser agents compare the options a person can use, a planner finds a way to serve more people, and a holder can volunteer to free the only option someone else has. A shared service enforces the commitments.

![OneSeat overview](evidence/overview.png)

## See the difference

On the home page select a resource illustration and choose **Play the example**. Each stage shows how the same three units can serve a different number of people. In [the interactive example](https://oneseat-poshith.vercel.app/#overview/play), Asha can use any repair appointment. Noor needs the earliest time and Ravi can only use the middle one. Try each rule. Letting Asha’s agents claim everything leaves two people waiting. Limiting everyone to one hold helps, but first come can still leave Noor out. Giving Asha the later time works for all three.

Choose **Change availability** and remove Asha’s last option. Now no plan can serve all three. Switch to equipment, workshops or printing to try different constraints. These examples run the [batch planner](sdk/event.js) in your browser with a simulated baseline. They never reserve anything.

![Three people served by the proposed group plan](evidence/coordination.png)

## Try the working agent network

One desk and three provider sites run four programs against a shared service. Each program has its own inventory, constraints and room. All people, offers and resources in the demo are samples.

| Open a working program | What makes a match possible |
| --- | --- |
| [Bike repairs](https://oneseat-poshith.vercel.app/?program=repairs#desk) | A service has to start and finish within the rider’s available hours. |
| [Equipment](https://oneseat-poshith.vercel.app/?program=equipment#desk) | A camera has to meet both a resolution requirement and a minimum loan period. |
| [Workshops](https://oneseat-poshith.vercel.app/?program=workshops#desk) | A participant needs the right experience level and enough time for the class. |
| [Printing](https://oneseat-poshith.vercel.app/?program=poster#desk) | Pickup, walking and setup must all fit before the presentation. |

![Browser agent demo](evidence/network.png)

1. Open **Bike repairs** as Asha. Select **Check sites**. Grant each read to load the three catalogs or decline one and inspect the result in **Agent log**.
2. Choose **Review North Hub** and approve the 09:00 hold. Asha is flexible. Noor can only make that appointment. With Asha at North, two of three people fit.
3. Choose **Review switch**. Compare the terms. Decline to keep the original hold or approve the move to South at 14:00. The database changes both slots together and preserves Asha’s original expiry. Three people can now fit.
4. Choose **View as Noor** to review the newly available slot. Noor still has to approve. Try the same sequence in another program. Each one has different eligibility rules.
5. Open the [recovery test](https://oneseat-poshith.vercel.app/?program=poster#lab/recovery) with a fresh room. Lose the reply to an approved hold, attempt a second one, then recover the original receipt.

![Choosing whether to free another person’s only option](evidence/switch.png)

The free event service may take about a minute to wake after inactivity. The separate event planner works in your browser while the service starts. Sample holds are temporary and specific to your room.

## Plan capacity for your own program

![Anonymous CSV and shortage explanation](evidence/planner.png)

The [batch planner](sdk/event.js) accepts up to 200 passes, 200 seats and 40 alternative sessions. Give each participant a short anonymous pass label. Rank valid choices starting at 1. Equal ranks are allowed. Blank or zero means unavailable. Keep labels free of commas. A minimal CSV looks like this.

```csv
Pass,A,B
Capacity,1,1
P01,1,2
P02,1,
```

Have existing assignments? Select **Already assigned some resources?** to load a worked example. Mark the current rank with a star (`1*`) if a holder may volunteer, or an exclamation mark (`2!`) to keep their exact choice fixed. Everyone who already has a place keeps a place. A preview never implies consent.

![Two possible volunteers, one fixed assignment and a waiting pass](evidence/chain.png)

Start from your existing assignments or first come and try **Preview these changes**. The planner finds an opening requiring the fewest volunteers for the next waiting pass it can accommodate. Protect a pass to see what remains possible. The suggested chain is a private draft. Only the single-holder flow in the agent demo can change a live sample hold.

We expand capacity into individual seat columns. A rectangular Hungarian assignment maximizes attendance before minimizing total rank. Waiting costs more than the sum of all available ranks. For shortages, an alternating search from waiting passes finds a set of people who collectively have too few reachable seats. Adding one of those seats is a reproducible experiment. Review the proposed assignments before making any commitments. The browser never transmits the list during import, planning or export. No seat is reserved by this private planning tool.

Our [evaluation](research/README.md) covers all 512 three-by-three eligibility patterns, 600 ranked groups, a 200-pass case and a hypothetical workshop using 702 completed survey responses. In the workshop simulation, serving the fewest-options group first reached the same attendance as the exact solver. Choose any of 11 hours, including two windows with no gain at all. Our [voluntary switch simulation](https://oneseat-poshith.vercel.app/#overview/evidence) asks what could still improve once first-come choices have already been made. See the [per-window results](evidence/workshop-simulation.json) and limitations.

## Run the demo

Use Node.js 24 or newer with npm. A local run needs no account, model key or separate database installation on supported platforms. On Windows you can run **Start OneSeat.cmd**. To start manually, open a terminal in this folder.

```sh
npm ci
npm run dev
```

On PowerShell with a restricted script policy, use npm.cmd. The launcher prints four local URLs. Leave it running while testing. Use Ctrl+C for a clean shutdown. If the local Postgres executable is unavailable for your platform, provide DATABASE_URL for an empty development database and ONESEAT_TEST_DB for a separate test database. Run the local server as a normal user.

| Site | What to try |
| --- | --- |
| [Overview](http://127.0.0.1:4360/) | Change availability in four scenarios and compare who gets a spot. |
| [Agent demo](http://127.0.0.1:4360/#desk) | Choose **Check sites**. Allow each read. Examine the real tool receipts in **Agent log**. |
| [Printing lab](http://127.0.0.1:4360/?program=poster#lab) | Expand the explanation. Delay South by 11 minutes. Restore South, then try the lost reply test on a fresh room. |
| [Developer kit](http://127.0.0.1:4360/#kit) | Change lab availability. Run the 512-pattern comparison. Download code, matching data and the interface guide. |
| [North Hub](http://localhost:4361/) · [Central Hub](http://[::1]:4362/) · [South Hub](http://localhost:4363/) | Each site publishes its own network and a read-only bridge. Ask a hub for its terms. |

Use the exact desk URL. The ports and hostnames identify four origins, including the IPv6 loopback address. The development database listens on loopback port 55475. Tests use 55476. Generated sites go to dist. Local credentials and database files live under .local and are excluded from Git.

## Reproduce the useful difference

In the [printing network](https://oneseat-poshith.vercel.app/?program=poster#desk), at the 5 pm session, posters must arrive by 4:50 pm for setup. If Asha takes North, Ravi takes Central and Noor is left with South, Noor arrives too late. Asha can instead arrive at 4:40 pm via South, five minutes later than her fastest option. Ravi keeps Central and Noor gets North. All three now have a viable plan. They still choose whether to approve their own holds.

Try “My session starts at 4:45 pm and my budget is 450 rupees”. Review the proposed constraints before the agent calls any shop. You can also edit the form directly, choose a different presenter, decline a site or change a pickup time. Sample offers remain visible as previews. The agent comparison uses only the offers verified in that turn.

![OneSeat group comparison](evidence/lab.png)

## What actually runs

1. **Four websites.** The build generates a manifest, network JSON, discovery files, action bridge and browser runtime at each origin. See [desk manifest](http://127.0.0.1:4360/agent-manifest.json), [agent graph](http://127.0.0.1:4360/one_seat.network.json) and [browser runtime](http://127.0.0.1:4360/runtime/index.js). Cognizant’s build script validates every generated network. [Upstream revision and license](kit/UPSTREAM.md).
2. **Browser agents.** The desk agent reads the pass, requests explicit permission for each approved publisher and loads its network in the browser. Only a fixed catalog question is accepted for partner calls. A partner read returns its published offer. The desk checks the fields against the event catalog before giving the feasibility agent any credit for that offer. Every agent action is read-only. The browser can explain, compare or check a receipt. Only the reviewed application controls initiate holds, switches or releases.
3. **Inference.** Guided demo uses a small, scripted model endpoint for reproducibility. Real network loading, tool execution, permission prompts, planner and database operations still run. Model settings support a visitor-supplied key for Otari, OpenAI or OpenRouter. A live provider may bill you and will receive your question and relevant tool results. The key stays in page memory until you reload or switch to guided mode. The tests intercept requests locally. Live provider acceptance and model quality are unverified.
4. **Planner.** The [ES module](sdk/index.js) accepts domain adapters. It keeps active holds fixed, maximizes the number of feasible assignments, then minimizes total cost. Arrival time is the print cost. The other programs use the person’s ranking of providers. The small-group solver exhaustively enumerates up to six passes and units for easy inspection. The separate switch search preserves every person already covered by the plan. The larger event planner uses the separate assignment algorithm above. [Adapter and HTTP guide](sdk/README.md).
5. **Commitment.** A PostgreSQL transaction locks one room, handles expiry by database time and checks the offer and pass versions. Two partial unique indexes independently limit active holds. A review ID lasts 60 seconds and binds the exact request. Approval stores the outcome with the hold. A repeated request sees its original decision. A new request still faces the capacity rules. A hold lasts 120 seconds. Expiry is enforced on the next operation, including inventory reads. Rooms expire after 24 hours.

### Lost reply exercise

Use a fresh room. In the lab prepare requests A and B for Asha. Approve South. The service saves the hold and deliberately drops the HTTP response, including transparent retries. Approve the already-prepared North request within 60 seconds. It should be refused. Read A’s receipt. You should see one active hold, with North still free. A tab reload also offers a **Check status** path. A real network outage can leave an operation pending. When inventory becomes unavailable, the page pauses changes and offers a refresh. A temporary read failure can trigger one retry. The client never automatically retries a hold, switch or release. Check the original receipt before doing anything else.

![Recovered receipt](evidence/recovery.png)

## Verification

With the local server running, use another terminal.

```sh
npm test
npm run test:browser
npm run test:conformance
```

- Unit and integration tests use a separate PostgreSQL instance. They include 100 two-request races for the same pass, 100 two-request races for the same unit, expiration, replay, stale versions, room separation, consented switches, expiry preservation and stale switch targets across all four programs.
- Browser tests use Chrome or Chromium. Set CHROME to its executable path if necessary. They block external calls, check the origins visited before permission, simulate a provider, trigger the actual dropped HTTP reply, test a refresh mid-recovery and check all four working programs, all four interactive comparisons, reduced motion, custom availability and viewport widths from 320 to 1360 pixels. To regenerate screenshots and the downloadable data, use `npm run test:browser -- --evidence`.
- For conformance, point AGENTIC_WEB_DIR at a checkout of [Cognizant’s repository](https://github.com/cognizant-ai-labs/agentic-web) containing conformance/check_site.mjs. The script runs the official scripted browser checker and partner checks. It writes local reports under test-output. Local HTTP and the loopback demo router produce warnings. A public HTTPS check with real inference remains necessary before submission.
- [Synthetic benchmark](sdk/benchmark.js) enumerates nine independent yes/no decisions for a three-by-three matrix. Bit 3p+s permits presenter p to use shop s in the listed order. Walking and pickup preferences stay fixed. A separate assignment enumeration computes maximum attendance. Of 512 patterns, first come reaches it in 417, fewest-options-first in 497, and the exact solver in 512. These counts have no assumed real-world frequency. [Download the rows](evidence/oneseat-patterns.csv).

### Live and public checks

- For local language routing, install Ollama with `llama3:latest` on the machine serving the local demo. Open the agent demo using the exact loopback address, open Model settings and choose **Use local Llama 3**. Run `npm run test:live` for nine real inferences across all four programs in Chrome. The model selects a read plan. The guided runner calls the browser tools and the interface derives its answer from verified terms. This local endpoint is disabled on hosted deployments. [Observed responses](evidence/llama3-local.json).
- `npm run test:public` visits the four hosted origins in a fresh room. It performs sample reservations and triggers the deliberate failed response. It intercepts its own provider-key test. `npm run test:public -- --official` runs the public scripted conformance and partner checks using the checkout specified above.
- Public [manifest](https://oneseat-poshith.vercel.app/agent-manifest.json) · [network](https://oneseat-poshith.vercel.app/one_seat.network.json) · [runtime](https://oneseat-poshith.vercel.app/runtime/index.js) · [North Hub](https://oneseat-north-poshith.vercel.app/) · [Central Hub](https://oneseat-central-poshith.vercel.app/) · [South Hub](https://oneseat-south-poshith.vercel.app/).
- The official scripted checks passed over HTTPS. The official P2 real-provider check is separate and remains unverified. A visitor can bring a key. Never share keys or enter private data into the demo.

## Scope and deployment

The people, providers, routes, prices and inventory are examples. One person can play every role within their private sample room. All four sites run from this repository. The event operator controls the participating pool. This demonstration cannot prevent duplicate holds placed outside it or identify a person who obtains multiple passes. It accepts no uploads or payments and sends no orders. Real use would require authenticated pass issuance, separate provider permissions, inventory reconciliation, capacity protection and a reviewed data-retention policy.

This deployment uses [render.yaml](render.yaml) for the ledger and private PostgreSQL instance and four Vercel production projects for the websites. The free database expires on **29 January 2027 at 00:28 UTC**. The planner continues to work separately. See [Render free service limits](https://render.com/docs/free). The public frontend is published separately from the Git-based API. Run `npm run build:public` to produce four allowlisted Vercel directories under test-output/production. Deploy each directory only to its matching project. For forks, set all four origins and ONESEAT_BACKEND to your own API origin, change the domains in render.yaml and deploy/verify.mjs and verify that no links point to the original demo.

For a self-hosted demo, choose four distinct HTTPS origins. Set ONESEAT_DESK, ONESEAT_NORTH, ONESEAT_CENTRAL and ONESEAT_SOUTH to the same four exact origins on every service, without trailing slashes. Set SITE to desk, north, central or south for each respective process. The platform provides PORT. Set NODE_ENV to production and provision a dedicated DATABASE_URL for the desk. Install dependencies, run `npm run build` with those origins and serve with `npm start`. Each origin needs the guided model endpoint. The desk also needs its database API. Verify /health on each, then rerun the official checks on the public sites and confirm how the production proxy handles dropped connections.

[Submission draft and recording outline](SUBMISSION.md) · [Apache-2.0 license](LICENSE) · [Cognizant components](kit/UPSTREAM.md). The local DM Sans font is provided via Fontsource with its font license copied into each generated site.
