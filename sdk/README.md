# OneSeat planner

The dependency-free ES module in index.js proposes matches for small groups. Download the module and workshop adapter from the developer kit. In a directory containing oneseat.js and workshop.js, use the following code in a browser module or a Node ES module.

```js
import { allocate } from './oneseat.js';
import { workshop } from './workshop.js';
const view = workshop.seed();
view.slots[0].withdrawn = true;
const result = allocate(view, workshop);
console.log(result.best); // morning uses labB, afternoon uses labC
```

## How to implement an adapter

- Supply up to six passes and six individual units. Each has a unique string id. A pass describes one need in one time window. A unit is one piece of capacity. The same participant can have separate passes for non-overlapping windows.
- Put requirements in pass.constraints and published terms in slot.terms. Mark withdrawn units with slot.withdrawn. The optional holds array records existing assignments with pass, slot and state fields. Supply the current authoritative snapshot, with at most one active hold per pass and per unit.
- Implement evaluate(pass, slot). Return a finite numeric cost and a reason. Lower costs are better. Use null for an eligible pair and a short reason string for a refusal. You may include extra facts for the interface.
- Call allocate(view, adapter, checked). Omit checked to consider all slots. Pass a list of verified slot IDs to restrict new choices. An empty list allows no new matches. Active holds stay fixed.
- Read .first for the first-come result, .fewest for a fewest-options-first comparison, .best for maximum coverage then minimum total cost, and .choices for eligibility. Ties follow traversal order. This is an exhaustive small-batch solver. It provides no general fairness guarantee.

## Find an opening

Call `relief(view, adapter)` to see whether a holder can move to a free unit. For each candidate it fixes the new assignment, keeps every other hold in place and recomputes the group plan. Only moves that expand coverage while keeping every previously covered pass in the plan are returned. Check `gained`, `before`, `after` and `plan` for the proposed effect. Include a unique hold ID when binding a result to a review. The planner has no authority to commit a move.

For larger groups, use the separate `event.js` module. A breadth-first search starts at the waiting passes and looks for a chain to a free unit. The first opening needs the fewest volunteers for one additional match. The returned steps start at the free end. Use the indices in `fixed` to protect participants who decline. The draft is separate from the globally optimized plan.

```js
import { planSchedule, findOpening } from './event.js';
const plan = planSchedule('Pass,A,B,C\nCapacity,1,1,1\nP1,1,2,\nP2,,1,2\nP3,1,,');
const path = findOpening(plan, plan.first);
console.log(path.steps); // P2 to C, P1 to B, P3 to A
console.log(findOpening(plan, plan.first, [0])); // null when P1 stays in A
```

If an organizer has already assigned some resources, use `1*` for a current first choice that could change with consent and `2!` for a fixed second choice. The rank can be any integer from 1 to 99. At most one marker is allowed per row. When a marker occurs anywhere in the file, `first` becomes the supplied assignment, unmarked passes start waiting, and `fixed` contains protected row indices. The optimized plan keeps all current holders served and respects fixed choices. Additional protected indices in `findOpening` apply to that draft only. Without markers the baseline is first come.

## Where a hold happens

A plan is advisory. The sample service in the source uses PostgreSQL, an event room lock and two unique indexes. Use the same event session for the requests below. Send `X-OneSeat: desk` and `X-OneSeat-Program` set to `repairs`, `equipment`, `workshops` or `poster` on each call. Mutations are same-origin JSON requests from the desk only.

1. POST /v1/rooms with kind matching the program header creates a private sample room and returns inventory. GET /v1/inventory refreshes it. The room cookie expires after 24 hours.
2. POST /v1/reviews with kind hold, pass, slot, passVersion and slotVersion. The result binds the terms to a new operation ID for 60 seconds. Show the terms and get approval.
3. POST /v1/holds with the approved id. A new hold lasts 120 seconds. An exact repeat returns the saved decision. A conflicting operation receives a conflict response.
4. If a reply disappears, GET /v1/operations/{id}. An undecided request can still be pending. Wait for its decision or review expiry. A successful original decision can coexist with an expired or released current hold.
5. To release, refresh inventory and prepare a new review with kind release, the current versions and hold set to the current hold ID. After approval POST /v1/holds/{hold}/release with the new review id.
6. To switch, prepare a review with `kind` set to `switch`, the current `hold` ID, `pass`, destination `slot`, `passVersion` and destination `slotVersion`. Show the replacement terms and the benefit. If the holder approves, POST /v1/holds/{hold}/switch with the new review id. The service rechecks availability, eligibility and who stands to gain. On success the replacement hold keeps the original expiration time. The waiting person can now request the freed unit separately.

The demo trusts the person operating the room to play all roles. A live program would require authenticated pass issuance, separate provider and attendee permissions, shared exclusive inventory, data retention rules and a larger-scale solver for larger groups. It cannot prevent a reservation made outside the participating inventory.
