# User Stories and Acceptance Criteria

Automated Asset Lifecycle Engine (AALE) — **Status: Core build complete**

These stories describe the requirements for the application. Stories 1–6 are built; the rest are ideas for next steps. See the [README](README.md) for the overview and known limitations.

---

## Built

### 1. Inbound device events

**As an** IT operations analyst, **I want** device events sent to a REST API that validates them, **so that** only clean data enters the system.

**Acceptance criteria**
- A valid hardware or software event returns 201 and is written to the Hardware Stage table.
- A missing hostname or an invalid event type returns 400.

### 2. Automatic lifecycle state

**As an** asset manager, **I want** each device's lifecycle state set automatically from lease and warranty data, **so that** I don't track expirations by hand.

**Acceptance criteria**
- A hardware event with a lease or warranty expiring within 30 days sets the asset to Pending Refresh.
- A hardware event with later or empty dates sets the asset to In Stock.
- A software-detected event sets the asset to Pending Review.

### 3. Data safeguards

**As an** asset manager, **I want** every asset record to have a lifecycle state, **so that** no asset is left untracked.

**Acceptance criteria**
- If the lifecycle state is empty, it defaults to In Stock.

### 4. Real device discovery

**As an** IT operations lead, **I want** the MID Server and Discovery to feed real device data into Hardware Stage, **so that** the system runs on actual network data and not simulated events.

**Acceptance criteria**
- When Discovery creates or updates a computer CI, a Hardware Stage event is written with the source "ServiceNow Discovery".
- A hostname that already has an Asset Lifecycle record does not get a second one.

### 5. Procurement and approval workflow

**As an** asset manager, **I want** a Service Catalog request created automatically for assets in Pending Refresh, and an approval workflow for assets in Pending Review, **so that** refreshes and software removals are handled without manual follow-up.

**Acceptance criteria**
- An asset that becomes Pending Refresh gets a Hardware Refresh Request, linked back to the asset.
- An asset that becomes Pending Review gets exactly one approval request.
- Approved sets the asset to In Stock. Rejected sets it to Pending Refresh.

### 6. Software policy for discovered software

**As a** security and compliance lead, **I want** software found by Discovery checked against a managed policy list, **so that** unapproved software is sent for review without anyone scanning inventories by hand.

**Acceptance criteria**
- Policy entries are Blocked, Approved or Ignored, matched case-insensitively on the software name; Blocked takes precedence over Ignored, which takes precedence over Approved.
- In blocklist mode, only Blocked matches are flagged. In allowlist mode, anything not Approved or Ignored is flagged.
- A flagged item sets the matching asset to Pending Review, and the approval request states the reason.
- Software that is not flagged leaves the asset unchanged.
- An administrator can change the mode with a system property, without editing any flow.

---

## Planned

### 7. Duplicate-safe CI handling

**As a** CMDB owner, **I want** the Identification and Reconciliation Engine to prevent duplicate configuration items, **so that** the CMDB stays accurate.

### 8. Policy that learns and re-checks

**As a** security and compliance lead, **I want** approval decisions to update the policy list and installed software to be re-evaluated on a schedule, **so that** the policy stays current and older installs are not missed.
