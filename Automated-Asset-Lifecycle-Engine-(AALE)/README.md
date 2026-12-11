# Automated Asset Lifecycle Engine (AALE)

*Automating IT asset lifecycle decisions so hardware renewals and unapproved software are caught before they become cost or audit problems.*

**Status:** ✅ Core build complete: event ingestion, lifecycle automation, tracking numbers, MID Server + Discovery feeding AALE (hardware and software), a software policy with approvals, and the ITSM layer (catalog requests and approvals). 🎬 Demos 1–3 are posted; Demo 4 (Discovery to software policy) is coming.

## 🎯 The Business Problem

Organizations track what they own and pay for (ITAM) separately from what is actually running on the network (ITOM), and the work that follows (ITSM) is often manual. When these stay disconnected:

- Hardware runs past its lease or warranty and nobody notices until it fails or costs extra
- Unapproved or unrecorded software goes unreviewed
- Audits turn into manual spreadsheet reconciliation
- Someone has to notice a problem *and* remember to open the right request

## 💡 Business Impact

- **Avoid surprise costs:** assets nearing lease or warranty expiry are flagged early
- **Reduce audit and compliance risk:** software that breaks policy is surfaced for human review
- **Save manual effort:** lifecycle states, requests, tasks and approvals are created automatically, with a trackable ID on every event and asset
- **Keep everything traceable:** each asset links to the request raised for it

## 👥 Stakeholders

| Role | What they need |
|---|---|
| IT Asset Manager | A reliable view of every asset's lifecycle state |
| Procurement | Early notice of renewals and refreshes |
| Security / Compliance | Visibility into, and a decision on, unapproved software |
| Service Desk | Traceable records they can reference by number |

See [USER_STORIES.md](USER_STORIES.md) for the detailed requirements.

## 🔄 The Process

```mermaid
flowchart TD
A["Device event<br/>(REST API)"] --> B["Hardware Stage<br/>(raw event, HWN number)"]
A2["Discovery scans a computer<br/>(computer CI created or updated)"] --> F1["Flow: Process Discovered Computer"]
F1 --> B
B --> C["Flow: Process Inbound Hardware Data"]
C --> D["Asset Lifecycle record<br/>(ALN number)"]
D -->|"Lease or warranty within 30 days"| E["Pending Refresh"]
D -->|"Dates later or empty"| F["In Stock"]
E --> H["Flow: Raise Hardware Refresh Request"]
H --> I["Catalog request + tasks<br/>(linked back to the asset)"]
S["Discovery finds software<br/>(software instance created)"] --> S1["Flow: Process Discovered Software"]
S1 --> P["Action: Evaluate Software Policy<br/>(Software Policy table + mode)"]
P -->|"Flagged"| G["Pending Review"]
P -->|"Not flagged"| F
D -->|"Software-detected event"| G
G --> J["Flow: Review Detected Software"]
J --> K{"Approver decision"}
K -->|"Approved"| F
K -->|"Rejected"| E
```

### Software policy

Discovered software is checked against a **Software Policy** table. Each entry has a name and a policy: **Blocked**, **Approved** or **Ignored**.

- **Matching:** case-insensitive "contains" on the software name.
- **Precedence:** Blocked beats Ignored, which beats Approved.
- **Mode** (system property `x_1839598_automa_0.software_policy_mode`):
  - `blocklist` (default): only software matching a Blocked entry is flagged.
  - `allowlist`: anything that is not Approved or Ignored is flagged, so unknown new software is caught too.

### Business rules

| Condition | Resulting state | What happens next |
|---|---|---|
| Hardware event (REST or Discovery), lease or warranty expires within 30 days (empty dates ignored) | Pending Refresh | A Hardware Refresh Request is raised automatically, with tasks for the right teams, and linked back to the asset |
| Hardware event, dates not expiring soon or empty | In Stock | None |
| Software-detected event (REST), or discovered software the policy flags | Pending Review | An approval is requested. **Approved** sets the asset to In Stock. **Rejected** sets it to Pending Refresh, which raises a refresh request |
| Discovered software the policy does not flag | No change | None |

**Assumptions:** lease and warranty dates come from a procurement or ITAM source (Discovery cannot see them), so they are supplied through the REST API today. The 30-day window is a configurable business rule, not a fixed standard.

## 📏 How Success Would Be Measured

Targets would be agreed with stakeholders. Candidate measures:

- Share of assets with a known lifecycle state
- Number of expiring assets flagged before expiry
- Time from detection to a refresh request or review decision
- Software items reviewed vs. left unreviewed

## ✅ What's Built

| Component | Details |
|---|---|
| Scripted REST API | `POST /api/x_1839598_automa_0/aale_inbound_events/events` validates `hostname` and `event_type`, then writes the event to Hardware Stage. Returns 201 with the new record's sys_id, or 400 on bad input. |
| Hardware Stage table | Staging table for inbound events. Each row gets a Hardware Number (HWN0001001, ...). |
| Asset Lifecycle table | The managed record of each asset and its state. Each row gets an Asset Lifecycle Number (ALN0001001, ...). |
| Auto-numbering | Number Maintenance counters plus a read-only number field on each table, for traceability like Incident numbers. |
| Flow: Process Inbound Hardware Data | Creates an Asset Lifecycle record and sets its state when a Hardware Stage record is created. |
| Business Rule | Defaults Lifecycle State to In Stock if it is ever empty. |
| Service Catalog item: Hardware Refresh Request | Variables for hostname, asset lifecycle number and expiry date. Generates tasks for the right teams. |
| Flow: Raise Hardware Refresh Request | When an asset becomes Pending Refresh, submits the catalog request and writes the request back onto the asset record (Hardware Refresh Request field). Runs once per asset. |
| MID Server + Discovery | MID Server validated; Discovery scans a Windows host into the CMDB (hardware, OS, installed software). |
| Flow: Process Discovered Computer | Triggers when Discovery creates or updates a computer CI. Skips hostnames that already have an Asset Lifecycle record, otherwise writes a Hardware Stage event (source: ServiceNow Discovery), which starts the normal hardware flow. |
| Software Policy table | `x_1839598_automa_0_software_policy`: software name, policy (Blocked / Approved / Ignored), notes. Seeded with 10 sample entries. |
| System property: software policy mode | `x_1839598_automa_0.software_policy_mode` = `blocklist` or `allowlist`. |
| Action: Evaluate Software Policy | Input: software name. Outputs: `should_flag` and `reason`. Reads the policy table and the mode property. |
| Flow: Process Discovered Software | Triggers when Discovery creates a software instance on a computer. Finds the matching Asset Lifecycle record, runs the policy action, and sets Pending Review if the software is flagged. |
| Flow: Review Detected Software | When an asset becomes Pending Review, asks for approval (with the reason in the request). Approved sets In Stock. Rejected sets Pending Refresh. The decision is recorded in the Approval field. |
| Seed scripts | `seed/seed_hardware_stage.js` creates sample hardware events. `seed/seed_software_policy.js` creates the sample policy entries. Both are safe to re-run. |

### Sample payload

```json
{
"hostname": "DEMO-LT-0001",
"event_type": "hardware_status",
"ci_class": "cmdb_ci_computer",
"serial_number": "SN-DEMO-LT-0001",
"lease_expiration": "2026-12-01"
}
```

Use a lease date within 30 days of today. Expected response: `201 Created`. The asset appears in Asset Lifecycles as Pending Refresh, and a Hardware Refresh Request (with tasks) appears in Requested Items, linked from the asset.

## ⚠️ Known Limitations

This is a portfolio build, so I'd rather be clear about where it stops:

- **Policy matching is by name.** It uses "contains" on the software name, so a lookalike name could slip past a Blocked entry. A real version would also match on publisher, signature or hash.
- **Only new software is checked.** The flow runs when a software record is created. Software already installed, and approved software that later changes, is not re-evaluated. A scheduled re-check would close this.
- **Decisions don't update the policy.** Approving or rejecting an item does not add it to the Software Policy table.
- **Unlisted software depends on the mode.** In blocklist mode, new software that is not listed is ignored. In allowlist mode it is flagged.
- **Matching is by hostname.** The software flow acts only when exactly one Asset Lifecycle record matches the computer's hostname.
- **Lease and warranty dates are supplied, not discovered.** Discovery can't see them. In a real environment they'd come from procurement or an ITAM source.
- **Single approver.** Software review goes to one approver (System Administrator), not a group, and there's no escalation or reminder.
- **One refresh request per asset.** The flow runs once per record to prevent duplicates, so a second expiry on the same asset won't raise another request.
- **The loop isn't closed.** Completing the refresh request doesn't yet update the asset's lifecycle state.
- **No notifications.** Requests and approvals are created, but no emails or alerts go out.
- **Not production-hardened.** There's no authentication model beyond basic REST access, no volume testing, and it runs on a developer instance.

## 🤖 Built with AI assistance

I built AALE with Claude as a development assistant, mainly for drafting scripts, debugging and talking through design choices. I designed the process, made the decisions, reviewed the code, and tested every flow on my instance. AI is not a component of the app: it does not call Claude or Now Assist at runtime.

## 🎥 Demos

See the [demos folder](demos/) for the walkthroughs, the payloads I used, and steps to reproduce them.

## ▶️ Try it

The app is built in a ServiceNow developer instance and backed up through ServiceNow Source Control. The application source is in a separate repository: **[servicenow-asset-engine](https://github.com/Yaaseen1/servicenow-asset-engine)**. This repository holds the documentation and test data.

1. Import the app from the source-control repository above into a ServiceNow developer instance.
2. Run `seed/seed_hardware_stage.js` and `seed/seed_software_policy.js` in Scripts - Background (scope: the AALE app).
3. Send your own event with the sample payload (REST API Explorer works), or let Discovery scan a machine.
4. Open **Asset Lifecycles** to see states set.
