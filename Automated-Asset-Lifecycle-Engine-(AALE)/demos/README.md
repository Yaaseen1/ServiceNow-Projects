# AALE Demos

Short walkthroughs of AALE running in a ServiceNow developer instance. Demos 1 and 2 include the exact payload I sent, so you can reproduce them.

| Demo | What it shows | Video | Payload |
|------|---------------|-------|---------|
| 1. REST event to automatic refresh request | An inbound hardware event creates an Asset Lifecycle record and raises a hardware refresh request automatically | [Watch on LinkedIn](https://lnkd.in/p/gWYinaqN) | [demo1-payload.json](demo1-payload.json) |
| 2. Approval flow | A software-detected event puts the asset in Pending Review, goes to an approver, and moves to In Stock once approved | [Watch on LinkedIn](https://lnkd.in/p/ggx_s484) | [demo2-payload.json](demo2-payload.json) |
| 3. Discovery and MID Server | A MID Server and a Quick Discovery scan fill in a CMDB record for a lab machine (hardware, OS, installed software) with no manual input | [Watch on LinkedIn](https://lnkd.in/p/gwv34R3N) | None (Discovery, no REST call) |
| 4. Discovery to software policy | Discovered software is checked against the Software Policy. A blocked item sends the asset to Pending Review with an approval that explains why | [Watch on LinkedIn](https://lnkd.in/p/gNVd2PXM) | None (Discovery data, no REST call) |

## How to reproduce Demos 1 and 2

1. In ServiceNow, open **REST API Explorer** and choose the `aale_inbound_events` API.
2. Select `POST /events`.
3. Paste the payload from the demo's JSON file into the request body.
4. Use a new hostname and serial number each time, so you create a new asset instead of updating an old one.
5. Send the request, then check the **Asset Lifecycle** table (and **Requested Items** for Demo 1, or the approval for Demo 2).

Demo 1 depends on the lease expiration date. Set it to a date close enough to fall inside the refresh window.

## How to reproduce Demo 4

1. Run `seed/seed_software_policy.js` so the Software Policy table has its sample entries. Confirm the property `x_1839598_automa_0.software_policy_mode` is `blocklist`.
2. Make sure a computer scanned by Discovery already has an Asset Lifecycle record (Demo 3 creates one).
3. Create a **Software Instance** on that computer with a name containing `Internet Explorer`, for example `Internet Explorer DEMO` (matching is "contains", and Internet Explorer is a Blocked entry). Without Discovery, you can create it by hand in `cmdb_software_instance`, but the flow only fires for records whose computer was discovered by ServiceNow.
4. Open **Executions** in Workflow Studio to see *Process Discovered Software* run, then check the asset: it moves to **Pending Review**, and an approval appears with the reason.
5. Approve (asset returns to In Stock) or reject (asset moves to Pending Refresh).
6. Optional: set the mode property to `allowlist` and add a new, unlisted software instance to see it flagged too.

Clean up afterwards: delete the test software record and set the asset back to In Stock.

## Not covered yet

Event Management (turning monitoring alerts into lifecycle events) is a possible next build and has no demo yet. See Known Limitations in the main README for what the current build does not do.
