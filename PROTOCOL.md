# Prospective protocol — coordinate adapter contract

Frozen before numerical execution. Test printed CooperRisk Eq4–9 as a component formula; no authors' source, trained pipeline or dataset has been obtained.

## Scientific question

Can a one-step relative-coordinate adapter match a conventional full world-to-ego conversion of the printed risk formula across arbitrary passive translations and rotations? Also demonstrate why directly using world positions, or choosing another heading while forming relative positions, need not preserve the canonical field.

The paper already specifies a unified ego-CAV coordinate system. The world-unadapted input is a deliberate caller-contract violation, not evidence of a defect in the authors' code. The compact adapter is an algebraic simplification of a conventional conversion; no new risk model, superiority over that control or roadway-safety improvement is claimed.

## Frozen inputs

All13two-vehicle scenes, four positive coefficient profiles, ten global translations and four global rotations are in STUDY_INPUTS.json. All scenes and constants are authored, not sampled real traffic or calibrated values. The paper only states that c0..c4 are positive. Keep mass/speed/heading effects and the coincident-position boundary case. Total2080transformed cases, four methods each.

A passive coordinate change rotates both position vectors by theta, adds the same translation to both, and adds theta to both headings. Velocities and masses are unchanged. This changes descriptions of the same geometry, not vehicle motion. Translation and rotation tests do not simulate trajectory evolution, communication delay or model uncertainty.

## Formula interpretations and controls

Risk magnitude is exactly the printed Eq4, with severity dv from Eq5. Do not clip, cap, normalize or treat the magnitude as a collision probability. A zero denominator is explicitly singular; retain it as a status with no finite number. No arbitrary epsilon is added.

- world-unadapted: apply Eq8/9 to absolute world positions with each vehicle's world heading, then subtract. This intentionally bypasses the stated ego-frame input convention.
- canonical-ego: translate the ego to the origin; rotate the other offset by the ego heading; make both headings relative to ego. Apply printed Eq8/9 in that canonical frame. This is the stronger conventional input adapter.
- relative-participant: compute the world relative offset ego−other, then rotate it by the other participant's world heading. This is algebraically equal to the canonical two-stage conversion for this current-ego query.
- relative-ego: rotate the same relative offset by the ego heading. It is a tempting invariant heading choice but is not assumed equivalent to the canonical field.

All rotations use the printed matrix[[cos(h),sin(h)],[-sin(h),cos(h)]]. The square root in Eq4 includes c2*(ds/exp(c3*dv))²+c4*dl². Preserve the units/boundary assumptions as illustrative.

## Measurements and independent validation

Record transformed positions/headings, severity, offsets, denominator, singular status and finite risk for every case/method. Relative-participant versus canonical comparisons use rtol1e−6/atol1e−9, with singular statuses required to agree. Compare each method under a coordinate change with its own zero-rotation/zero-translation reference. Report exact invariance violations and maximum relative change on the12noncoincident authored scenes; singular mismatches are a separate count. Keep the coincident scene visible and separate from finite ratios.

Also report relative-ego versus canonical value differences rather than hiding a semantically different but invariant method. Do not select favorable scenes or constants after execution. No population confidence interval: this is a finite deterministic contract census.

Independent checker: mpmath1.3.0 at80decimal digits, complex-plane rotations, direct printed scalar formulas and independent case enumeration from input JSON. It must reconstruct every saved quantity and aggregate and confirm the adapter algebra at high precision. A fresh full run must produce byte-identical JSON records/summary. Preserve first outcomes/failures; correctness plumbing changes need a recorded explanation and must not alter the frozen inputs or reporting boundary.

## Application

A coordinate-audit workbench shows physically unchanged vehicles while a user switches saved map origins/rotations. Compare all four formula interpretations, inspect risk-versus-origin plots, view singular/heading controls, and export exact saved cases with a review note. This is an integration review aid, not a real driving risk monitor or advice for controlling a vehicle.
