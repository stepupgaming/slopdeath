# Layer 3 — Macro-Structure & 50-Point Stop-Slop Rubric

Surface word swaps fail when the skeleton is AI-shaped: StoryScope achieved 93.2% F1 on fiction structure alone (93.9% even after human surface edits), and SlopShape achieved 97.0% F1 on B2B web content even after forcing models to rewrite 73% of 13-word sequences. Fix structure **before** editing vocabulary.

## Refactor vs. Recreate Decision Gate

| Signal | Use **Refactor** (74% replace / 18% delete / 8% insert) | Use **Recreate** (extract verified facts, discard draft) |
| --- | --- | --- |
| Thesis & stance | Clear, situated thesis already present | Generic "both sides" summary or repeated cliché argument |
| Opening & ending | Direct open, minor filler tail | Roadmap intro (*"In this guide..."*) + recap conclusion |
| Paragraph weight | Asymmetric, emphasis matches importance | Democratic equal-length paragraphs/bullets |
| Slop / Rubric | EQ-Bench Slop < 55 and Rubric ≥ 28 | EQ-Bench Slop ≥ 55 or Rubric < 28 or ≥ 2 structural flags |

## Mandatory Macro-Structure Surgery (Pass 1)

1. **Kill the Tell-It-Three-Times Loop:** Delete roadmap intros and thesis-recap endings (77% of AI blogs recap vs. 12% of human posts). End on a concrete implication, a vivid detail, an unresolved tension, or simply stop once the final piece of evidence lands.
2. **Break Democratic Attention Allocation:** Spend ~60% of the word budget on the hardest, most interesting claim. Compress supporting or obvious points to a single crisp sentence.
3. **Counter Argument Collapse:** Vanilla LLMs repeat identical op-ed arguments 96.6% of the time along a rigid `claim → hedged support → proposal` arc. Commit to a narrow, falsifiable stance and anchor sub-claims in specific cases.
4. **Preserve One Real Dead End or Tradeoff:** Real practitioners hit dead ends, revert attempts, and accept tradeoffs. Keep at least one concrete limitation rather than claiming zero-cost perfection.

## The 50-Point Stop-Slop Self-Audit Rubric

Score the finished draft 1–10 on each dimension. If total **< 35/50**, run one targeted revision pass (hard cap: 2 passes total).

| Dimension | 1–3 (Slop) | 4–6 (Passable) | 7–10 (Human Craft) |
| --- | --- | --- | --- |
| **Directness** | Throat-clearing intro, staged run-ups, false agency | Answer appears by paragraph 2 | Concrete lead in sentence 1; named human/system actors |
| **Rhythm** | Metronomic CV < 0.24, runs of equal sentences, trailing `-ing` tails | Some variation, occasional triplet crutches | CV 0.40–0.70; natural contrast between short punches and developed clauses |
| **Trust** | Unanchored multipliers, missing baselines, generic claims | Some facts, minor vagueness | 100% Fact-Lock survival; concrete dates, deltas, sources, honest single hedges |
| **Authenticity** | Generic house voice, synthetic balance, scripted warmth | Clean prose, slightly neutral | Matches Voice DNA habits, committed stance, unfakeable specifics |
| **Density** | Mean word length > 5.3, Latinate bloat, filler transitions | Moderate tightening needed | Mean word length ~4.90–4.95; zero redundant words; ≤ 1.25× length cap |
