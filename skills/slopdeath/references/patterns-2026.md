# Layer 4 — Late-2026 Syntactic & Lexical Tell Catalog

> **Anti-Backfire Rule (Pink Elephant + Balloon Effect):** Never paste giant negative banlists into a generation prompt. Use this catalog for **post-draft auditing** and **positive craft rewrites** (deleting clichés rather than mapping them to a single substitute).

## 1. Hard Defects (Immediate Exit Code 1)

- **Chatbot wrappers:** `Sure! Here's...`, `Certainly!`, `As an AI...`, `Great question!`, `Hope this helps!`, `Let me know if you'd like me to adjust...`
- **Unfilled placeholders:** `[Insert ...]`, `[TODO]`, `[TBD]`, `[Your Name]`, `[Link]`
- **AI tracking links:** `utm_source=chatgpt.com`, `utm_source=claude`, `utm_source=perplexity`
- **Unanchored multipliers (`reg-unanchored-multiplier`):** `10x faster`, `300% boost` without a nearby before/after baseline and workload
- **Low-burstiness vapor:** Sentence-length CV `< 0.24` paired with `0` concrete anchors (numbers, dates, citations, file paths, URLs)

## 2. Durable 2026 Syntactic & Rhetorical Frames (Primary Targets)

| Frame | AI Tell Pattern | Positive Craft Repair |
| --- | --- | --- |
| **Corrective antithesis** | *"It's not just X—it's Y"*, *"rather than merely X, Y"*, *"less X, more Y"* | Delete the negative half and assert *Y* directly (≤ 1 per 1k words). |
| **Staged run-ups** | *"Here's the thing:"*, *"Here's why:"*, *"What nobody tells you"*, *"Let's unpack"* | Delete the ramp-up; begin on the actual claim. |
| **Importance flagging** | *"This distinction matters because"*, *"cannot be overstated"*, *"underscores the importance"* | Show the concrete cost or consequence instead. |
| **Tradeoff avoidance** | *"without sacrificing"*, *"without compromising"*, *"best of both worlds"* | Name the real tradeoff accepted. |
| **False agency** | *"the decision emerged"*, *"the architecture demands"*, *"the ecosystem empowers"* | Name who decided or what mechanism acted. |
| **Trailing `-ing` tails** | *"..., highlighting the enduring..."*, *"..., ensuring seamless..."*, *"..., paving the way..."* | Delete the commentary tail or split into a finite-verb sentence (≤ 1/article). |
| **Copula avoidance** | *"serves as a"*, *"stands as a"*, *"boasts a"* | Use plain *is, are, has*. |
| **Rule-of-three triplets** | Endless *"fast, reliable, and scalable"* triads | Cut to 2 concrete items or an asymmetric list (≤ 3–4/article). |
| **Summary bookends** | *"In this guide, we will explore..."*, *"In conclusion,"*, *"Ultimately,"* | Cut both bookends completely. |

## 3. Tiered Lexical Catalog (`avoid-ai-writing` split)

- **Tier 1A (High-Signal Provenance Markers):** `delve`, `tapestry`, `underscores`, `showcasing`, `meticulous`, `intricate`, `multifaceted`, `nuanced`, `paramount`, `pivotal`, `vibrant`, `seamless`, `holistic`, `groundbreaking`, `transformative`, `foster`, `realm`, `testament`, `beacon`, `synergy`, `utilize`, `commence`, `facilitate`, `leverage`, `streamline`, `elevate`, `unlock`, `ever-evolving`.
- **Tier 1B (Clarity Edits — lower weight, NOT standalone proof of AI):** `in order to`, `due to the fact that`, `it is worth noting that`, `needless to say`, `at the end of the day`, `a wide range of`, `plays a crucial role`, `in today's fast-paced world`.
- **Tier 3 (Multi-Word Boilerplate — high weight when ≥ 3 stack):** `navigate the complexities`, `unlock the full potential`, `bridge the gap between`, `game-changer`, `double-edged sword`, `paradigm shift`, `push the boundaries`, `only time will tell`, `remains to be seen`, `when it comes to`.

## 4. Protected Human Permissions (Do NOT Over-Correct)

- **Keep natural passive voice** when the system/artifact is the real subject (LLMs already underuse agentless passive by ~0.5×).
- **Repeat clear technical nouns** instead of synonym cycling ("elegant variation").
- **Keep contractions, conjunction openers (`And`/`But`/`So`), parenthetical asides, and single honest hedges** (*may, suggests, roughly*) when they fit Voice DNA.

## 5. Three-Document Replacement Tics Log (`unslop` rule)

Never map a banned cliché onto one favorite replacement phrase. If any substitute phrase (e.g., *in practice*, *the catch is*, *turns out*, *crucially*, *quietly*) recurs across **3 separate documents**, log it here and retire it for the next 5 pieces:

- *(Log recurring personal/agent tics here or track automatically via `slopdeath tracker`)*
