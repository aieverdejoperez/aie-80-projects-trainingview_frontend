# Planning tree alignment: frontend vs backend domain

Scope:

- Frontend source of truth: `frontend/apps/web/features/planning/seasons/api/contracts/_shared.ts`
- Backend domain source of truth: `backend/src/Modules/Training/Domain/Models/Planning/PlanningCycles.cs`

This document maps the planning tree used by the web app:

`Season -> Planning -> Macrocycle -> Mesocycle -> Microcycle -> SessionPlan`

against the backend domain model currently defined in `TrainingView.Training.Domain`.

## Executive summary

- The basic tree is implemented end to end: `Season -> Planning -> Macrocycle -> Mesocycle -> Microcycle -> SessionPlan` has application services, persistence and AppApi CRUD.
- The frontend still models a `Day` node between `Microcycle` and `Session`; the backend domain does not.
- `Day` is projected by AppApi by grouping `SessionPlan.Date`; it is not persisted.
- `SessionPlan` fields (`category`, `sport`, `distance_km`, `time_of_day`, `zones`) are mapped explicitly at the API boundary.
- The frontend `PlanningSchema` still carries deprecated season-like identity fields (`status`, `athlete_*`, `group_*`, `summary`, `load_series`) that are not present in the backend `Planification` entity.
- `Planning.mode` is out of scope and was removed from the FE contract on 2026-07-15.
- `periodization_model` is a planning-level guide only: it should come from a catalog selector, does not apply to `Season`, and should not trigger automatic content changes.
- Business changed the semantic boundary: `Season.Sport` is primary informational metadata only; it does not restrict season contents. `Planning` does not define a discipline restriction list; the planning discipline set is derived from the sessions it contains.
- Objective semantics are split by level: only `Season` carries event/date objectives (`SeasonObjective[]`); `Macrocycle` points to one of those objectives through `objective_id`; `Macrocycle` and `Mesocycle` keep text arrays for training objectives.
- Planning activation is shared state, not a frontend-only hint: `Planning.IsActive` and `Season.ActivePlanningId` are the source of truth, exposed via `GET season/:id/plan/active` and `POST plan/:id/activate`.

## Property mapping table

| Level | Frontend property | Backend property | Status | Notes |
|---|---|---|---|---|
| Season | `id` | `Season.Id` | aligned | Same conceptual identifier. |
| Season | `name` | `Season.Name` | aligned | |
| Season | `sport` | `Season.Sport` | info/context only | Primary sport metadata for the season. Informational only; it does not restrict planning contents or activities. |
| Season | `start_date` | `Season.Range.StartDate` | aligned conceptually | Backend stores a `DateRange`. |
| Season | `end_date` | `Season.Range.EndDateExclusive` | aligned conceptually | Frontend uses `end_date`; backend stores exclusive end date. |
| Season | `status` | `Season.Status` | aligned conceptually | Backend is free text; frontend constrains values. |
| Season | `objectives[]` | `Season.Objectives[]` | aligned conceptually | Canonical objective list for the season; see objective model below. |
| Season | `athlete_id` | `Season.AthleteId` | aligned | |
| Season | `athlete_name` | `Season.AthleteName` | aligned | |
| Season | `group_id` | `Season.GroupId` | aligned | |
| Season | `group_name` | `Season.GroupName` | aligned | |
| Season | `periodization_model` | n/a | not applicable | Business clarified that this concept does not apply at Season level. |
| Season | `sport_distribution[]` | `Season.SportDistribution[]` | derived / computed | Aggregate distribution of the discipline load present in the planned sessions. Read-only projection. |
| Season | `summary` | n/a | derived / computed | 100% calculated from season/planning dates and nested training data. Not authored directly. |
| Season | `active_planning_id` | `Season.ActivePlanningId` | persisted / source of truth | Current active planning for the season; shared across devices and roles. Do not rely on localStorage-only state. |
| Season | `updated_at` | n/a | backend-to-add | Freshness timestamp for lists, ordering and synchronization. |
| Planning | `id` | `Planification.Id` | aligned | Frontend uses `Planning`; backend entity is `Planification`. |
| Planning | `season_id` | `Planification.SeasonId` | aligned | |
| Planning | `name` | `Planification.Name` | aligned | |
| Planning | `start_date` | `Planification.Range.StartDate` | aligned conceptually | |
| Planning | `end_date` | `Planification.Range.EndDateExclusive` | aligned conceptually | |
| Planning | `sport` | `Planification.Sport` | transitional context echo | Not an authoring restriction. Modality visibility is derived from contained sessions. |
| Planning | `discipline_ids[]` | n/a | derived / not persisted | If exposed, this should be computed from the set of `SessionPlan.SportDisciplineId` values contained in the planning. |
| Planning | `mode` | n/a | removed / out of scope | Not part of the model for this phase. |
| Planning | `version_kind` | n/a | removed / out of scope | Version/workflow label is FE/SIKU semantics only and must not be persisted in the domain. |
| Planning | `is_active` | `Planification.IsActive` | persisted / source of truth | Active planning marker. This is part of the shared activation state together with `Season.ActivePlanningId`. |
| Planning | `sport_distribution[]` | Season projection in DTO | transitional / read-only | The current DTO echoes the Season value; the target is a planning-scoped calculation from sessions. |
| Planning | `macrocycles[]` | `Planification.MacroCycles[]` | aligned | |
| Planning | `status` | n/a | transitory season echo | Temporary UI echo of Season status; should not be modeled as planning-owned data. |
| Planning | `athlete_id` | `Season.AthleteId` (query projection) | derived / query-projected | Comes from `Season`, but the planning query may project it without requiring a prior season load. |
| Planning | `athlete_name` | `Season.AthleteName` (query projection) | derived / query-projected | Comes from `Season`, but the planning query may project it without requiring a prior season load. |
| Planning | `group_id` | `Season.GroupId` (query projection) | derived / query-projected | Comes from `Season`, but the planning query may project it without requiring a prior season load. |
| Planning | `group_name` | `Season.GroupName` (query projection) | derived / query-projected | Comes from `Season`, but the planning query may project it without requiring a prior season load. |
| Planning | `periodization_model` | `Planification.PeriodizationModel` | catalog-driven / guidance only | Planning-level guide selected from a static catalog (`3:1`, `4:1`, `atr`, `lineal`, `ondulante`). No automatic structural implications on tree content. FE move to F4. |
| Planning | `target_event` | n/a | deprecated / FE F4 | Legacy echo of the Season target objective; scheduled for removal from the frontend contract. |
| Planning | `target_date` | n/a | deprecated / FE F4 | Legacy echo of the Season target objective; scheduled for removal from the frontend contract. |
| Planning | `summary` | n/a | derived / computed | 100% calculated from the planning tree and its sessions. Not authored directly. |
| Planning | `load_series[]` | n/a | frontend-only | Derived/presentation data only. |
| Macrocycle | `id` | `MacroCycle.Id` | aligned | |
| Macrocycle | `plan_id` implicit via parent | `MacroCycle.PlanificationId` | aligned | Frontend does not surface this field in the schema. |
| Macrocycle | `name` | `MacroCycle.Name` | aligned | |
| Macrocycle | `start_date` | `MacroCycle.Range.StartDate` | aligned conceptually | |
| Macrocycle | `end_date` | `MacroCycle.Range.EndDateExclusive` | aligned conceptually | |
| Macrocycle | `objectives` | `MacroCycle.Objectives` | aligned conceptually | Training objectives only; `string[]` on the frontend, `IReadOnlyCollection<string>` on the backend. |
| Macrocycle | `type` | `?` | removed / out of scope | Removed from the FE contract; multi-pico is modeled with N macrocycles, not a macrocycle type. |
| Macrocycle | `color` | `MacroCycle.Color` | aligned | |
| Macrocycle | `objective_id` | `MacroCycle.ObjectiveId` | aligned / persisted | Reference to `SeasonObjective.id`. |
| Macrocycle | `mesocycles[]` | `MacroCycle.MesoCycles[]` | aligned | |
| Mesocycle | `id` | `MesoCycle.Id` | aligned | |
| Mesocycle | `macro_id` implicit via parent | `MesoCycle.MacroCycleId` | aligned | Frontend does not surface this field in the schema. |
| Mesocycle | `name` | `MesoCycle.Name` | aligned | |
| Mesocycle | `start_date` | `MesoCycle.Range.StartDate` | aligned conceptually | |
| Mesocycle | `end_date` | `MesoCycle.Range.EndDateExclusive` | aligned conceptually | |
| Mesocycle | `type` | `MesoCycle.Type` | aligned conceptually | Static doctrine enum of periodization phases: `preparation_general`, `preparation_specific`, `pre_competition`, `competition`, `transition`, `recovery`. Not a configurable catalog. |
| Mesocycle | `objectives[]` | `MesoCycle.Objectives[]` | aligned conceptually | |
| Mesocycle | `microcycles[]` | `MesoCycle.MicroCycles[]` | aligned | |
| Mesocycle | `focus_label` | `MesoCycle.FocusLabel` | aligned | ATR phase label only; presentation info, not an objective. |
| Microcycle | `id` | `MicroCycle.Id` | aligned | |
| Microcycle | `meso_id` implicit via parent | `MicroCycle.MesoCycleId` | aligned | Frontend does not surface this field in the schema. |
| Microcycle | `name` | `MicroCycle.Name` | aligned | |
| Microcycle | `start_date` | `MicroCycle.Range.StartDate` | aligned conceptually | |
| Microcycle | `end_date` | `MicroCycle.Range.EndDateExclusive` | aligned conceptually | |
| Microcycle | `focus` | `MicroCycle.Focus` | aligned conceptually | Static enum of microcycle intent: `volume`, `intensity`, `recovery`, `capacity`, `base`, `taper`. Not a configurable catalog. |
| Microcycle | `notes` | `MicroCycle.Notes` | aligned | |
| Microcycle | `days[]` | n/a | frontend-only / visual grouping | Day grouping is a calculated presentation layer over `SessionPlan.date`; no persisted `Day` node. |
| Microcycle | `target_tss` | `MicroCycle.TargetTss` | aligned / persisted | Target TSS (Training Stress Score): standardized load objective for the microcycle, adimensional (a.u.), stored as an integer >= 0. Current model does not define a per-subzone factor, so no realized-TSS derivation is implemented yet. |
| Microcycle | `sessions_count` | n/a | derived | Computed by AppApi from sessions. |
| Microcycle | `total_minutes` | n/a | derived | Computed by AppApi from sessions. |
| Microcycle | `zone_minutes` | n/a | derived | Computed by AppApi from session zones; not persisted. |
| Day | `id` | n/a | frontend-only / derived | Derived from microcycle id and date. No persisted node. |
| Day | `date` | n/a | frontend-only / derived | Grouping date; comes from `SessionPlan.Date`. |
| Day | `name` | n/a | frontend-only / derived | Derived from the weekday. No manual filling rule. |
| Day | `notes` | n/a | frontend-only / omitted | Empty in current data and not editable; do not persist unless a future rule defines a source. |
| Day | `sessions[]` | n/a | frontend-only / derived | Computed list of sessions grouped by date in query/view logic. |
| SessionPlan | `id` | `SessionPlan.Id` | aligned | Planned session identifier. |
| SessionPlan | `date` | `SessionPlan.Date` | aligned | |
| SessionPlan | `sportDisciplineId` / `sport_discipline_id` | `SessionPlan.SportDisciplineId` | aligned | This is the concrete discipline restriction for the session; it must be one of the planning disciplines. |
| SessionPlan | `name` | `SessionPlan.Name` | aligned | |
| SessionPlan | `type` | `SessionPlan.Type` | pending enum | Short training-typology enum to be closed with SIKU. Currently free text by inheritance; not a configurable BBDD catalog. |
| SessionPlan | `duration_min` | `SessionPlan.DurationMinutes` | aligned conceptually | Naming differs; same unit. |
| SessionPlan | `intensity` | `SessionPlan.Intensity` | aligned conceptually | Manual global session intensity, informative only, not auto-evaluated against intensity zones. Static enum: `low`, `moderate`, `high`, `maximal`. |
| SessionPlan | `description` | `SessionPlan.Description` | aligned | |
| SessionPlan | `category` | `SessionPlan.Category` | aligned | Independent session area typology. Static enum: `sport`, `nutrition`, `physio`, `psychology`, `recovery`. |
| SessionPlan | `sport` | `SessionPlan.Sport` | aligned | Concrete discipline/modality of the session, from the modality-level catalog. |
| SessionPlan | `distance_km` | `SessionPlan.DistanceKm` | aligned conceptually | Naming differs (`distance_km` vs `DistanceKm`). |
| SessionPlan | `time_of_day` | `SessionPlan.TimeOfDay` | aligned conceptually | Frontend uses `HH:MM` string; backend uses `TimeOnly?`. |
| SessionPlan | `zones[]` | `SessionPlan.Zones[]` | aligned | Sole intensity-repartition model for the session: N zones with minutes and optional distance per zone. |
| SessionPlanZone | `zone` | `SessionPlanZone.Zone` | aligned | |
| SessionPlanZone | `minutes` | `SessionPlanZone.Minutes` | aligned | |
| SessionPlanZone | `distance_km` | `SessionPlanZone.DistanceKm` | aligned conceptually | Naming differs (`distance_km` vs `DistanceKm`). |
| SportDistributionEntry | `sport` | `SportDistributionEntry.Sport` | aligned | |
| SportDistributionEntry | `pct` | `SportDistributionEntry.Percentage` | aligned conceptually | Naming differs (`pct` vs `Percentage`). |

## Objective model

- `Season.Objectives[]` is the canonical objective collection for the season.
- Each `SeasonObjective` item carries the event objective data: `id`, `name`, `date`, `priority`, `location`, `notes`.
- `Macrocycle.objective_id` links the macrocycle to one of the season objectives; it does not duplicate event/date data.
- `Macrocycle.objectives[]` and `Mesocycle.objectives[]` are training-objective text lists.
- `Mesocycle.focus_label` is a phase label from the ATR model, not an objective.

## Implemented API surface

- `GET season/list`, `GET season/:id`, `POST season/create`, `PATCH season/:id`, `DELETE season/:id`, duplicate and status change.
- `GET season/:id/plan/versions`, `GET season/:id/plan/active`, `POST season/:id/plan`, `GET/PATCH plan/:id`, `POST plan/:id/activate`.
- `POST/PATCH/DELETE` for macrocycles, mesocycles and microcycles under their owning planning path.
- `POST/PATCH/DELETE` for session plans under their owning microcycle path.
- Planning versions in the same season may overlap; overlap protection remains inside a single planning tree for macro/meso/micro siblings.
- Activation persists both `Planification.IsActive` and `Season.ActivePlanningId`.
- Migration `CompletePlanningTreeManagement` removes superseded TV-706 columns and adds `active_planning_id`, `objective_id`, planning `periodization_model` and `target_tss`.

## Remaining projection and integration work

1. Keep `Season.Sport` as informational metadata in the API contract; do not enforce it as a restriction on planning contents or activities.
2. Add `Season.updated_at` in backend if the list/detail UI should sort or display freshness.
3. If the API exposes a discipline list for Planning, derive it from the contained sessions; do not treat it as input or an authoring constraint.
4. Stop persisting the legacy `Season.SportDistribution` projection once its read-time calculation is implemented. The frontend no longer authors it on season creation.
5. Decide whether `Planning.summary`, `Planning.load_series`, and the duplicated season fields on `Planning` should:
   - move to a Season DTO,
   - be derived in application services,
   - be projected in planning queries from Season,
   - or be persisted in the planning aggregate.
6. Normalize naming at the API boundary:
   - `DurationMinutes` <-> `duration_min`
   - `Percentage` <-> `pct`
   - `DistanceKm` <-> `distance_km`
   - `EndDateExclusive` <-> `end_date`

## Removed for this phase

- `Planning.mode` (removed from FE contract on 2026-07-15)
- `Planning.version_kind`
- `Macrocycle.type`
- `Planning.target_event`
- `Planning.target_date`

`Planning.status` remains only as a transitory query projection from `Season`; it is not persisted on `Planification`.

## Static enums by level

- `Mesocycle.type`: doctrine enum, fixed values, not configurable in BBDD.
- `Microcycle.focus`: doctrine enum, fixed values, not configurable in BBDD.
- `SessionPlan.type`: pending short enum of training typologies; final list to be closed with SIKU. Not a configurable BBDD catalog.
- `SessionPlan.intensity`: static enum, not configurable in BBDD.
- `SessionPlan.category`: static enum, not configurable in BBDD.
- `SessionPlan.sport`: catalog-driven modality value, not a configurable BBDD catalog.

## Active planning

- The active planning must be persisted, not inferred from a local frontend flag.
- The active state has two synchronized pieces:
  - `Planning.IsActive` identifies the active planning row.
  - `Season.ActivePlanningId` identifies the active planning from the season root.
- `GET season/:id/plan/active` should be the read endpoint for the current active planning.
- `POST plan/:id/activate` should atomically promote one planning as active and update the season reference.
- Frontend-local storage can still be used as a UX hint, but it is not the source of truth.

## Season status catalog

- stable code values for business logic;
- localized labels for UI;
- backend validation against the same closed set;
- no editability by end users unless the product explicitly turns it into a managed catalog.

This is a reference catalog for `Training`, not part of the sports discipline catalog.

## Computed fields: `sport_distribution`

`sport_distribution` is a read-only aggregate view over the planned sessions.

Rules:

- it is derived from `SessionPlan` data, not authored directly;
- it can be projected at any hierarchy level;
- the same calculation rule must be reused everywhere;
- it represents the distribution of dedication/load by discipline or modality within the visible subtree.

Because it is derived, it should not be treated as a persistence field in either Season or Planning.

## Computed fields: `summary`

Frontend-defined inputs available today:

- Season / Planning date range:
  - `start_date`
  - `end_date`
- Training tree:
  - `macrocycles[]`
  - `mesocycles[]`
  - `microcycles[]`
  - `days[]`
  - `sessions[]`
- Session measures:
  - `duration_min`
  - `distance_km`
  - `intensity`
  - `category`
  - `sport`
  - `zones[]` (per-zone distribution; use this as the source for realized load comparison)
- Microcycle aggregated signals already present in the contract:
  - `target_tss` (target standardized load; no realized-TSS derivation is implemented yet because subzones do not carry a factor to apply)
  - `sessions_count`
  - `total_minutes`
  - `zone_minutes`
- Weekly load series for charting:
  - `load_series[]`
  - `week`
  - `load`
  - `ctl`
  - `atl`
  - `tsb`
  - `zone_minutes`

The current schema exposes only the result fields:

- `duration_weeks`
- `volume_h`
- `distance_km`
- `peak_load`

So the implementation rule is:

- do not persist `summary` as user-authored data;
- compute it from the tree / load series / session aggregates at read time or as a backend projection;
- keep frontend and backend formulas aligned before wiring persistence.

## `periodization_model`

This field is a planning guide, not a structural driver.

Rules captured for the review:

- it does not apply to `Season`;
- it lives on `Planning`;
- it uses the agreed static value set and is validated in the backend domain;
- it does not automatically change the tree, phases, or macro/meso/micro contents;
- it is a conceptual aid for the coach to define the plan.

Catalog values agreed for the first pass:

- `3:1`
- `4:1`
- `atr`
- `lineal`
- `ondulante`

Frontend will move the selector in F4.

## Catalog clarification: Sport vs Discipline

The backend already has a dedicated sports catalog in `backend/src/Modules/SportsCatalog/Domain/Models`:

- `Sport` = top-level catalog item.
- `Discipline` = child catalog item with `SportId`, used to specialize a sport.
- `IntensityZoneTable` = catalog keyed by `DisciplineId`.

That means:

- `Season.Sport` is a top-level catalog choice used as primary metadata and UI default/context only.
- `Planning` should derive its discipline set from the sessions it contains.
- `SessionPlan.SportDisciplineId` is the first place where the catalog clearly needs the more specific `Discipline` key.

Important: the backend domain does not currently expose `SportId` or `DisciplineId` on `Season` or `Planification`; it only stores `Sport` as a string. So if the goal is full catalog alignment, the API needs a decision:

1. Keep `Season.Sport` as declarative metadata and let the frontend render it as contextual UI/default information, without enforcing any restriction.
2. Derive any planning-level discipline list from `SessionPlan.SportDisciplineId` values in the nested sessions.
3. Decide whether the frontend should resolve display labels from catalog data or continue using local enums until catalog queries are wired.

My inference from the current domain is:

- `Season` should remain unrestricted at the sport level; the sport value is declarative, not a validator.
- `Planning` should not author a discipline restriction list; it should surface the set of disciplines present in its sessions if needed.
- `SessionPlan` is where `Discipline` becomes mandatory because of `SportDisciplineId` and intensity zones.

That is an inference, not yet confirmed by a backend DTO or application service.

## Implementation note

The backend domain enforces these invariants:

- range containment is enforced at every level,
- planning versions may overlap inside a season,
- overlap checks exist for macro / meso / micro siblings inside one planning,
- child ownership is validated by parent id.
- `target_tss` is an integer greater than or equal to zero.
- planning periodization, session intensity and session category use the TV-706 static values.

TV-779's additional side effect of creating an `Activity` without a start time is intentionally not part of this basic tree CRUD. The current `Activity` aggregate requires `StartAtUtc`; implementing that side effect safely also requires a nullable/date-only activity lifecycle plus update/delete synchronization and transaction handling with `SessionPlan`.





