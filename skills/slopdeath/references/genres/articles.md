# Genre Playbook — Articles, B2B Blogs, Technical Posts & Academic Manuscripts

> **Primary Failure Mode:** Tell-it-three-times summary recaps (77% AI vs 12% human), repeated debate arguments (96.6%), heavy Latinate word length (5.2–5.7 chars), and hallucinated citations.
> **Target Cadence:** Burstiness CV 0.40–0.70; ~4.90–4.95 chars/word; asymmetric sections (~60% budget on the hardest claim); zero recap conclusions.

## Core Rules
- **H.E.A.R.T. Opening:** Deliver the core answer or narrow situated thesis inside the first 150–200 words. Back stats with named sources, dates, and live links.
- **No Recap Endings:** Delete *"In this guide, we will explore..."* and *"Ultimately,..." / "In conclusion,..."*. Close on a concrete implication, scene, or stop when the last proof lands.
- **Technical Blogs:** Open directly at the failure mode or bottleneck without *"evolving landscape"* setup. Document **one real dead end** you hit, state **one committed engineering judgment**, and bind every benchmark to exact hardware, dataset, or workload.
- **Op-Eds & Journalism:** Counter Argument Collapse with a committed stance; keep human quotations ragged and spoken rather than smoothing them into uniform house prose.
- **Academic & Scientific Manuscripts:**
  - Draft Thesis, Methods, and Results in your own words (faint AI-editing band).
  - **NEVER** pass scholarly manuscripts through commercial "bypasser" tools.
  - Lock every APA/IEEE/numeric citation, number, and quote via `scripts/gate.py verify`.
  - Strip defensive throat-clearing and inflated verbs (*delves, underscores, showcases, fosters*) while **retaining single honest scientific hedges** (*suggests, risk of, preliminary*).
  - Preserve natural agentless passive voice where the method or artifact is the subject.
