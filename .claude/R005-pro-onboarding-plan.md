# R005 Coach/Pro Onboarding — Implementation Plan

Branch `laurent`. Work dir `apps/web`. Mirror athlete-step trio + pro-welcome.

## Wizard order (8 steps, linear)
welcome(C001 done) → details(C002) → expertise(C003) → verify-identity(C004) →
verify-processing(C005) → verified(C006) → services(C007) → session-tour(C008) →
invite-athlete(C009) → finish(home).

Segments shown in BranchTopBar: 8. C005 + C006 share "PASO 5 DE 8" per Figma.

## Data layer (Carles layer — minimal, marked)
- contracts/_shared.ts: add ProOnboardingStep enum (datos-profesionales,
  especializacion, servicios) + Zod data schemas; extend OnboardingStepPayload union.
  Comment: // NOTE(Carles): coach onboarding step contract/mock
- mocks/handlers.ts: PUT /onboarding/step/:step already generic → extend stepNumber map.
- KYC domain: new contract kyc.contract.ts (submit + status) + mock + query hook.
  TODO(Pedro) transport-only stub.
- Invite domain: new contract coach-invite.contract.ts (create link + send email) +
  mock + hook. TODO(Pedro).
- Services domain: persisted as the 'servicios' onboarding step (reuse save-step).

## Store
New lib/onboarding/pro-onboarding-store.ts (Zustand, persisted) with pro draft
slices: datosProfesionales, especializacion, servicios + patch/save. Mirrors
athlete store. (Carles layer — minimal.)

## Per screen: view-props.ts + view.tsx + container.tsx + page.tsx
Reuse BranchTopBar. New ProWizardShell (topbar + footer Anterior/Siguiente) OR
each view brings its own footer like pro-welcome. Use Button (eventId reuse:
onboarding.step.next / .skip / .complete), Input primitives. NO raw button/input,
NO hex, copy via useDict (new pro_* dict sections, 7 locales).

## Routes
config.ts onboarding.pro children: details, expertise, verify-identity,
verify-processing, verified, services, session-tour, invite-athlete. routes:gen.

## Verify
routes:gen (no drift) · typecheck 0 · boundaries:audit scope new clean ·
tokens:audit no new errors · lint clean new files.
