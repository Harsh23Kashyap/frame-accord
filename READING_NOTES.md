# Jiaqi Ma — CooperRisk source review

## Identity and contact boundary

The official UCLA profile identifies Jiaqi Ma as Professor in Civil and Environmental Engineering and Computer Science, with mobility/transportation research. This is not a photonics namesake. The lab's current joining page invites applications from master's, doctoral, undergraduate, visiting and postdoctoral candidates, with a CV and interest statement. That invitation does not establish an available placement. Original294 Jiaqi/name/contact aliases and the new campaign showed no match. No Gmail or outreach was used.

## Full reading coverage

CooperRisk: A Driving Risk Quantification Pipeline with Multi-Agent Cooperative Perception and Prediction, Mingyue Lei, Zewei Zhou, Hongchen Li, Jia Hu and Jiaqi Ma, arXiv2506.15868v1.

All eight pages and533physical extracted lines were read to EOF in two bounded ranges: SectionsI–V, acknowledgement, all36references, all equations, TableI and Figures1–4 captions. Rendered page4 was inspected to resolve the risk and coordinate equations. Other figures were read through text/captions, not a complete visual audit. No supplement is linked by the inspected arXiv record or HTML.

## Pipeline and evidence in the paper

The pipeline uses late-fused PointPillar detections, a scene-consistent multi-modal/multi-agent trajectory predictor, Gaussian trajectory-distribution risk maps and a downstream MPC planner. The predictor combines agent-intention, context and scene attention. The risk function combines a mass-weighted relative-speed severity term and an anisotropic distance/exposure term.

The reported evaluation uses V2XPnP, a real sequential V2X dataset, with a2second history and3second prediction horizon at2Hz. TableI compares constant velocity, LSTM, QCNet, MTR and CooperRisk under V2X, single-agent and ground-truth perception. The paper reports lower collision and overlap rates and tests communication noise and delays. Those are the authors' results; none is reproduced by the proposed component diagnostic.

The printed risk equation on page4 is:

V=(c0*dv²+c1)/sqrt(c2*(ds/exp(c3*dv))²+c4*dl²)

dv=mA/(mA+mB)*sqrt(vA²+vB²−2*vA*vB*cos(alpha)). Eq8 rotates the ego absolute position by its heading; Eq9 rotates the other absolute position by the other's heading; Eq6/7 subtract the two rotated positions. Constants c0..c4 are described as positive, but numerical values/calibration are not given. Eq10 describes a hierarchical risk distribution without an executable integration recipe. The paper does not supply enough detail to infer those choices.

## Specific untested concern and frame-contract qualification

Writing R(h) for the printed world-to-heading rotation, the printed offset is R(hA)*xA−R(hB)*xB. After translating both world positions by t, the offset changes by (R(hA)−R(hB))*t. With different headings it generally depends on the map origin. This algebra is a hypothesis about the literal printed coordinate convention, not evidence that the authors' implementation has a defect.

SectionIII.A explicitly consolidates detections into a unified ego-CAV frame. This substantially qualifies the concern: directly feeding arbitrary world positions into Eq8/9 can violate the pipeline's stated input convention. Do not call this an established defect in CooperRisk.

A conventional adapter first recenters at the ego vehicle, rotates world positions into its heading frame, and makes headings relative to the ego. For the current two-vehicle query, it yields the offset R(hB)*(xA−xB), expressed in the other participant's heading frame. A one-step relative-coordinate implementation should match that stronger two-stage control. The initially considered R(hA)*(xA−xB) is also origin-invariant but can change the anisotropic risk field; it is retained as a non-equivalent heading-choice control, not assumed to be a correction. No efficacy or novelty advantage over a conventional adapter is implied.

## Artifact checks

The main PDF/HTML contains no project/code link. A GitHub repository search for CooperRisk returned no results, and one focused web search exposed paper/index pages rather than an identifiable author implementation. This is a dated search observation, not proof that no code exists.

The cited V2XPnP project is Zewei-Zhou/V2XPnP at62d216cd8132e1dbee41bfefb54f19171a8096a1. Its complete non-truncated tree has27entries. README was read to EOF: dataset1.0 links to Box, sample data to Google Drive and a future code release schedule. No source implementation or annotations are present in the inspected tree. The license badge/section is commented out and no root license is present; no license is inferred. This is the dataset/predecessor repository, not CooperRisk's code. No traffic recordings, sample archive, trained model or native planning pipeline was downloaded or run.

## Proposed study boundary

Test the literal printed Eq4–9 under passive coordinate changes on explicitly authored two-vehicle inputs and positive illustrative constants. Include same-heading controls, different-heading cases and coincident-position boundary cases. Compare a participant-heading relative adapter with a conventional full world-to-ego conversion, plus an ego-heading relative control that is invariant but need not preserve the canonical field. Freeze all inputs, tolerances and algebra before execution. Report deterministic contract failures, including singularities; do not call an illustrative risk value a collision probability or a calibrated safety threshold. This does not evaluate cooperative perception, learned Gaussian predictions, MPC, roadway safety, CR/EPA/TOR or the paper's44.35% claim.
