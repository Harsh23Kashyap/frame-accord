# Frame Accord

A coordinate-input review tool related to [CooperRisk](https://arxiv.org/abs/2506.15868), by Mingyue Lei, Zewei Zhou, Hongchen Li, Jia Hu and Jiaqi Ma.

[Live workbench](https://harsh23kashyap.github.io/frame-accord/) · [Frozen protocol](PROTOCOL.md) · [Pre-execution numerical clarification](PRE_EXECUTION_NUMERICS.md) · [Full paper reading](READING_NOTES.md)

## Finding

A one-step participant-heading relative-coordinate adapter matches a conventional world-to-ego conversion of the printed risk formula in all 2,080 authored cases. An ego-heading relative expression remains origin-invariant but disagrees with that canonical field in 720 cases. This is a finite coordinate-contract result, not a better risk predictor or an improvement over the conventional adapter.

The paper already specifies a unified ego-CAV coordinate system. Direct world-coordinate input deliberately bypasses that convention: it has 864 invariance violations among 1,440 finite-reference comparisons, with another 480 comparisons singular or numerically degenerate. Those observations do not establish a defect in the authors' implementation, which was not obtained.

## What was run

Thirteen authored two-vehicle scenes, four illustrative positive coefficient profiles, ten global translations and four global rotations give 2,080 cases and 8,320 component evaluations of printed Eq4–9. The coefficients are not calibrated; the paper does not provide numeric values for them. A passive coordinate change does not move the vehicles.

An independent 80-digit complex-plane oracle checks every saved quantity, the adapter algebra and all summary counts. A fresh run reproduced records.json and summary.json byte for byte. Nine scientific file seals preserve the source pin, inputs, protocol, pre-execution numerical clarification, runner, checker and first outputs.

Both canonical and participant-relative expressions have zero coordinate-invariance violations over 1,920 eligible noncoincident transformations at the frozen tolerance. Coincident positions remain singular. Positive denominators below 1e−9 are explicitly flagged as ill-conditioned; their raw quotient is retained, with no epsilon or clipping. Unstable values are excluded from finite-reference ratios and counted separately. The conditioning policy was committed before execution after static inspection of the frozen crossing input.

## Application

Choose a saved scene, coefficient profile, coordinate rotation and origin. The physical scene view stays fixed while coordinate labels change. Compare all four interpretations, inspect an origin-response chart with a labeled logarithmic ratio axis, follow a finite conversion explanation and export all ten saved origins with a review note. Singular and ill-conditioned cases remain selectable.

The page shows saved calculations. It is not a traffic simulator, driving monitor, calibrated collision probability or vehicle-control interface.

## Reproduce

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python study/check_seals.py
.venv/bin/python study/check.py results/first
node study/check_site.mjs
# Optional fresh execution, preserving the first run:
.venv/bin/python study/run.py results/fresh
```

Recorded environment: Python 3.14.7, mpmath 1.3.0, CPU, no stochastic execution or GPU/model service. The runner requires a new output directory. Serve `website/` over HTTP for the app. See `LOCAL_QA.md` for browser checks and manual gaps.

## Source coverage and limits

The complete eight-page paper, 533 physical text lines, all equations, Table I, figure captions, acknowledgement and all 36 references were read. Rendered page 4 was checked to resolve the printed equations. Other figures have text/caption coverage rather than a complete rendered audit.

No identifiable CooperRisk implementation was obtained from inspected paper links and focused searches. The cited V2XPnP predecessor repository was inspected at `62d216cd8132e1dbee41bfefb54f19171a8096a1`; its full 27-entry tree contained no usable implementation or annotations, and its README linked dataset downloads and a release schedule. No traffic data or native source was downloaded or run. The source-acquisition boundary is recorded, not a claim that no implementation exists elsewhere.

No cooperative perception, learned Gaussian prediction, MPC, communication-noise robustness, EPA/TOR/CR evaluation or reproduction of the paper's 44.35% result was performed. The implementation is independent, the cited paper is not redistributed, and no affiliation or endorsement is implied.
