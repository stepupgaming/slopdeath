#!/usr/bin/env python3
"""
Slopdeath Offline Deterministic Verifier & Fact-Lock Gate (Zero Dependencies).

Implements Layer 5 of the 2026 Six-Layer Humanization & Authenticity Architecture:
  - Audit mode: hard defects, late-2026 syntactic frames, Tier 1A/1B/3 lexical scan,
    EQ-Bench Slop Score (60% words + 25% antithesis + 15% trigrams), stylometric
    metrics (burstiness CV, mean word length, trailing -ing, triplets, MTLD),
    50-point Stop-Slop heuristic rubric, and optional Voice DNA override parsing.
  - Verify mode: Pre/post-edit Fact-Lock entity/date/number/quote/URL/citation/merge-token
    diff + Sloptrim's 5 semantic invariants + strict <= 1.25x word-count cap.
  - Supports plain report, --json, and --sarif output for CI/CD gating.

Exit codes:
  0 = clean (no hard defects / Fact-Lock passed)
  1 = hard defect(s) or Fact-Lock invariant violation(s)
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path
from typing import Any

ABBREV_RE = re.compile(
    r"\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|Fig|No|U\.S|U\.K)\."
)
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")
NOMINALIZATION_RE = re.compile(
    r"\b[a-z]{4,}(?:tion|sion|ment|ance|ence|ity|ness|ship|ism)s?\b", re.IGNORECASE
)
CONTRACTION_RE = re.compile(
    r"\b(?:i'm|i've|i'll|i'd|you're|you've|you'll|you'd|he's|she's|it's|we're|"
    r"we've|we'll|we'd|they're|they've|they'll|they'd|that's|there's|here's|"
    r"what's|who's|can't|won't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|"
    r"haven't|hasn't|hadn't|wouldn't|couldn't|shouldn't|let's)\b",
    re.IGNORECASE,
)
PASSIVE_RE = re.compile(
    r"\b(?:is|are|was|were|be|been|being)\s+[a-z]{3,}(?:ed|en|wn|ht|lt)\b(?!\s+by\b)",
    re.IGNORECASE,
)
TRIPLET_RE = re.compile(
    r"\b[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2},\s+"
    r"[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2},?\s+(?:and|or)\s+"
    r"[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2}\b",
    re.IGNORECASE,
)
TRAILING_ING_RE = re.compile(r",\s+[a-z]{4,}ing\b[^.!?\n]{3,90}[.!?]", re.IGNORECASE)
ANCHOR_RE = re.compile(
    r"(?:\b\d+(?:\.\d+)?%|\$\d[\d,.]*|\b(?:19|20)\d{2}\b|"
    r"\b\d+(?:\.\d+)?\s?(?:ms|s|sec|min|hr|kb|mb|gb|tb|x|×|pts?|words?|rows?|users?)\b|"
    r"https?://\S+|\b[A-Za-z0-9_/-]+\.[a-z]{1,4}:\d+\b|arXiv:\d{4}\.\d{4,5})",
    re.IGNORECASE,
)
BASELINE_WINDOW_RE = re.compile(
    r"\b(?:from\s+\d|to\s+\d|vs\.?|versus|compared\s+to|baseline|down\s+from|"
    r"up\s+from|on\s+\d|benchmarked|measured)\b",
    re.IGNORECASE,
)

# Fact-Lock extractors
NUMBER_RE = re.compile(
    r"(?:\$\d[\d,]*(?:\.\d+)?[kKmMbB]?|\b\d[\d,]*(?:\.\d+)?(?:\s?%|×|x|\s?"
    r"(?:ms|s|sec|min|hr|hours|days|weeks|months|years|kb|mb|gb|tb|pts?|words?|rows?|tokens?))\b|"
    r"\b\d+(?:,\d{3})+(?:\.\d+)?\b|\b\d+\.\d+\b)"
)
NUMBER_NOUN_RE = re.compile(
    r"\b(\d[\d,.]*(?:%|×|x|[kKmMbB])?)\s+([A-Za-z][A-Za-z0-9_-]{2,20})\b"
)
DATE_RE = re.compile(
    r"\b(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
    r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
    r"\s+\d{1,2}(?:,\s*\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|"
    r"May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|"
    r"Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|\d{4}-\d{2}-\d{2}|(?:19|20)\d{2})\b"
)
QUOTE_RE = re.compile(r'"([^"\n]{6,260})"|“([^”\n]{6,260})”')
URL_RE = re.compile(r"https?://[^\s)\]>]+")
CITATION_RE = re.compile(
    r"(?:\([A-Z][A-Za-z-]+(?:\s+et\s+al\.?)?(?:,\s*(?:19|20)\d{2}[a-z]?)\)|"
    r"arXiv:\d{4}\.\d{4,5}(?:v\d+)?|\[\d{1,3}(?:,\s*\d{1,3})*\])"
)
MERGE_TOKEN_RE = re.compile(r"(?:\{\{[^{}\n]+\}\}|\{[A-Za-z_][A-Za-z0-9_]*\}|%[sd])")
HEDGE_RE = re.compile(
    r"\b(?:may|might|could|suggests?|appears?\s+to|likely|unlikely|roughly|"
    r"approximately|around|about|tends?\s+to|risk\s+of|can\s+lead\s+to|"
    r"in\s+some\s+cases|preliminary|unverified)\b",
    re.IGNORECASE,
)
MEASUREMENT_RE = re.compile(
    r"\b(?:measured|recorded|scored|reached|dropped|fell|rose|reduced|cut|averaged|found)"
    r"\s+(?:to\s+|from\s+|by\s+|at\s+)?\d",
    re.IGNORECASE,
)
ATTRIBUTION_RE = re.compile(
    r"\b(?:claimed|claims|argued|argues|reportedly|allegedly|according\s+to|"
    r"vendor\s+claims?|self-reports?)\b",
    re.IGNORECASE,
)
CRITICISM_NEG_RE = re.compile(
    r"\b(?:fails?|failed|failure|broken|degrades?|degraded|corrupts?|corrupted|"
    r"flawed|weak|weaker|worse|worsens?|collapses?|collapsed|unreliable|fragile|"
    r"cannot|never|not\s+reliable)\b",
    re.IGNORECASE,
)
CRITICISM_POS_RE = re.compile(
    r"\b(?:succeeds?|reliable|robust|strong|flawless|seamless|accurate|"
    r"solves?|guarantees?|eliminates?\s+all)\b",
    re.IGNORECASE,
)

RULES: list[dict[str, Any]] = [
    {
        "id": "defect-chatbot-preamble",
        "label": "Leftover chatbot preamble/wrapper",
        "tier": "hard-defect",
        "category": "defect",
        "regex": re.compile(
            r"^(?:sure[,!]|certainly[,!]|of course[,!]|absolutely[,!]|great question[!.]|"
            r"here(?:'s| is) (?:a |the |your )?(?:revised|humanized|updated|draft|rewritten|polished)|"
            r"i(?:'d| would) be happy to|as an ai(?: language model)?)",
            re.IGNORECASE | re.MULTILINE,
        ),
        "suggestion": "Strip conversational wrapper completely; start directly with content.",
    },
    {
        "id": "defect-chatbot-outro",
        "label": "Leftover chatbot sign-off",
        "tier": "hard-defect",
        "category": "defect",
        "regex": re.compile(
            r"(?:hope this helps[!.]|let me know if you(?:'d| would) like me to "
            r"(?:adjust|tweak|expand|refine)|feel free to ask if you need)",
            re.IGNORECASE,
        ),
        "suggestion": "Delete AI assistant closing chatter.",
    },
    {
        "id": "defect-unfilled-placeholder",
        "label": "Unfilled template placeholder",
        "tier": "hard-defect",
        "category": "defect",
        "regex": re.compile(
            r"\[(?:insert [^\]]+|todo|tbd|your [a-z ]+|company name|date|link|metric|name here|placeholder)\]",
            re.IGNORECASE,
        ),
        "suggestion": "Replace placeholder with a verified concrete fact or delete.",
    },
    {
        "id": "defect-ai-utm-link",
        "label": "AI tracking UTM parameter left in URL",
        "tier": "hard-defect",
        "category": "defect",
        "regex": re.compile(r"utm_source=(?:chatgpt\.com|claude|perplexity|openai)", re.IGNORECASE),
        "suggestion": "Strip AI referral query parameters from URLs.",
    },
    {
        "id": "defect-unanchored-multiplier",
        "label": "Unanchored multiplier claim (reg-unanchored-multiplier)",
        "tier": "hard-defect",
        "category": "defect",
        "regex": re.compile(
            r"\b(?:\d+(?:\.\d+)?\s?[x×]\s+(?:faster|better|cheaper|higher|more|quicker|stronger)|"
            r"(?:up to\s+)?\d{2,3}%\s+(?:faster|more efficient|productivity|boost|increase))\b",
            re.IGNORECASE,
        ),
        "suggestion": "Pair multiplier with a real before/after baseline and workload.",
    },
    {
        "id": "frame-corrective-antithesis",
        "label": "Corrective antithesis ('not X, but Y')",
        "tier": "2",
        "category": "antithesis",
        "regex": re.compile(
            r"\b(?:it(?:'s| is) not (?:just |merely |simply |about )?[^.,;\n]{2,55}(?:—|--|,)?\s*"
            r"(?:it(?:'s| is)|but)|not (?:just|merely|simply) [^.,;\n]{2,45},\s*but(?: also)?|"
            r"rather than merely [^.,;\n]{2,45},|less (?:about )?[a-z]+(?: [a-z]+)?,\s*more (?:about )?[a-z]+)",
            re.IGNORECASE,
        ),
        "suggestion": "Delete the negative disavowal and state Y directly.",
    },
    {
        "id": "frame-staged-runup",
        "label": "Staged run-up / faux-insight opener",
        "tier": "2",
        "category": "staged-runup",
        "regex": re.compile(
            r"\b(?:here(?:'s| is) the (?:thing|truth|catch|kicker|reality|secret|part)|"
            r"here(?:'s| is) why|the truth is|what nobody tells you|plot twist|"
            r"let(?:'s| us) (?:unpack|dive in|dive into|break this down)|spoiler alert)\s*[:—,-]?",
            re.IGNORECASE,
        ),
        "suggestion": "Cut the theatrical ramp-up and start with the claim.",
    },
    {
        "id": "frame-importance-flag",
        "label": "Self-announcing importance flagging",
        "tier": "2",
        "category": "importance-flag",
        "regex": re.compile(
            r"\b(?:this (?:distinction |shift |change )?matters because|cannot be overstated|"
            r"stands as a testament|underscores the (?:enduring |growing |critical )?(?:importance|significance|need)|"
            r"highlights the (?:crucial|vital|pivotal) role)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Show concrete stakes instead of announcing that it matters.",
    },
    {
        "id": "frame-tradeoff-avoidance",
        "label": "Tradeoff-avoidance crutch",
        "tier": "2",
        "category": "tradeoff-crutch",
        "regex": re.compile(
            r"\b(?:without sacrificing|without compromising|best of both worlds|"
            r"seamlessly blending|striking the (?:perfect|delicate) balance)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Name the real tradeoff accepted.",
    },
    {
        "id": "frame-false-agency",
        "label": "False agency (inanimate subject acting like a person)",
        "tier": "2",
        "category": "false-agency",
        "regex": re.compile(
            r"\bthe (?:decision|architecture|landscape|ecosystem|framework|approach|shift|data|platform|solution) "
            r"(?:emerged|demands|speaks|invites|empowers|unlocks|drives|promises|delivers)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Name the actual human or system actor and use a concrete verb.",
    },
    {
        "id": "frame-trailing-ing",
        "label": "Trailing present-participial -ing commentary clause",
        "tier": "2",
        "category": "trailing-ing",
        "regex": re.compile(
            r",\s+(?:highlighting|underscoring|ensuring|demonstrating|fostering|paving the way|"
            r"reflecting|signaling|enabling|allowing|creating|making it|ultimately leading|"
            r"leaving readers|offering a|providing a)\b[^.!?\n]{4,90}[.!?]",
            re.IGNORECASE,
        ),
        "suggestion": "Delete the commentary tail or split into a finite-verb sentence.",
    },
    {
        "id": "frame-copula-avoidance",
        "label": "Copula avoidance (evading plain 'is/are/has')",
        "tier": "1B",
        "category": "copula-avoidance",
        "regex": re.compile(
            r"\b(?:serves as a|stands as a|acts as a|boasts a|represents a key)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Replace with plain 'is', 'are', or 'has'.",
    },
    {
        "id": "frame-summary-bookend",
        "label": "Tell-it-three-times roadmap or recap ending",
        "tier": "structural",
        "category": "bookend",
        "regex": re.compile(
            r"\b(?:in this (?:guide|article|post|essay|piece), we (?:will |'ll )?(?:explore|examine|cover|walk through)|"
            r"in conclusion,|to summarize,|in summary,|all in all,|ultimately, it comes down to|at its core,)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Delete roadmap intros and summary recaps.",
    },
    {
        "id": "tier1a-provenance",
        "label": "Tier 1A provenance frequency word",
        "tier": "1A",
        "category": "lexical-1a",
        "regex": re.compile(
            r"\b(?:delv(?:e|es|ed|ing)|tapestry|underscor(?:e|es|ed|ing)|showcas(?:e|es|ed|ing)|"
            r"meticulous(?:ly)?|intricate(?:ly)?|multifaceted|nuanced|paramount|pivotal|vibrant|"
            r"groundbreaking|transformative|holistic|seamless(?:ly)?|foster(?:s|ed|ing)?|"
            r"in the realm of|beacon of|synerg(?:y|ies)|testament to|ever-evolving|evolving landscape|"
            r"utiliz(?:e|es|ed|ing)|commenc(?:e|es|ed|ing)|facilitat(?:e|es|ed|ing)|leverag(?:e|es|ed|ing)|"
            r"streamlin(?:e|es|ed|ing)|elevat(?:e|es|ed|ing))\b",
            re.IGNORECASE,
        ),
        "suggestion": "Replace inflated provenance word with plain Germanic wording or a concrete detail.",
    },
    {
        "id": "tier1b-clarity",
        "label": "Tier 1B clarity filler",
        "tier": "1B",
        "category": "clarity-1b",
        "regex": re.compile(
            r"\b(?:in order to|due to the fact that|it is worth noting that|needless to say|"
            r"at the end of the day|a wide range of|plays a (?:crucial|key|vital) role|"
            r"in today(?:'s|s) (?:fast-paced|modern|digital) world)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Tighten for clarity (weighted lower than provenance tells).",
    },
    {
        "id": "tier3-boilerplate",
        "label": "Tier 3 boilerplate phrase",
        "tier": "3",
        "category": "boilerplate-3",
        "regex": re.compile(
            r"\b(?:navigate the complexities|unlock the full potential|bridge the gap between|"
            r"game-?changer|double-edged sword|paradigm shift|push the boundaries|"
            r"only time will tell|remains to be seen|in a world where|when it comes to)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Delete stock boilerplate and describe the concrete mechanism.",
    },
    {
        "id": "frame-fiction-somatic",
        "label": "Fiction somatic cliché",
        "tier": "2",
        "category": "fiction-cliche",
        "genres": ["fiction"],
        "regex": re.compile(
            r"\b(?:breath (?:he|she|they|i) didn(?:'t| not) know (?:he|she|they|i) (?:was|were) holding|"
            r"chest tightened|cold sweat|white knuckles|heart hammered against|ozone and rain)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Mix plain emotion naming with specific behavioral detail.",
    },
    {
        "id": "frame-fiction-attractor-name",
        "label": "LLM fiction attractor character name",
        "tier": "2",
        "category": "fiction-cliche",
        "genres": ["fiction"],
        "regex": re.compile(
            r"\b(?:Elara|Kael|Elias|Lyra|Aria Vance|Marcus Thorne|Seraphina|Aurelia|Kaelen)\b"
        ),
        "suggestion": "Replace attractor name with an ordinary grounded name.",
    },
    {
        "id": "frame-script-cliche-hook",
        "label": "Cliché YouTube / podcast opener",
        "tier": "2",
        "category": "staged-runup",
        "genres": ["scripts"],
        "regex": re.compile(
            r"\b(?:have you ever wondered|in today(?:'s|s) (?:video|episode)|what if i told you|"
            r"welcome back to the channel|now, let(?:'s| us) move on to|there are pros and cons to both)\b",
            re.IGNORECASE,
        ),
        "suggestion": "Open directly on a concrete fact, number, or contrarian claim (<15s aloud).",
    },
    {
        "id": "frame-sycophancy",
        "label": "Scripted workplace/social sycophancy",
        "tier": "2",
        "category": "sycophancy",
        "genres": ["replies", "comments"],
        "regex": re.compile(
            r"\b(?:i hope this (?:email|message|note) finds you well|let me know if you have any questions!|"
            r"great point!|you(?:'re| are) (?:totally |absolutely )?right to point that out|"
            r"i (?:completely )?share your frustration|what do you think\?\s*$)\b",
            re.IGNORECASE | re.MULTILINE,
        ),
        "suggestion": "Lead with the direct answer or narrow point; drop scripted warmth.",
    },
]

OVERUSED_WORDS = {
    "delve", "delves", "delving", "tapestry", "underscores", "underscore",
    "underscoring", "showcasing", "showcase", "meticulous", "meticulously",
    "intricate", "multifaceted", "nuanced", "paramount", "pivotal", "vibrant",
    "seamless", "seamlessly", "holistic", "groundbreaking", "transformative",
    "foster", "fostering", "realm", "testament", "beacon", "synergy", "utilize",
    "utilizing", "leverage", "leveraging", "streamline", "elevate", "unlock",
    "empower", "landscape", "ecosystem", "comprehensive", "robust",
    "furthermore", "moreover", "consequently", "ultimately",
}

SLOP_TRIGRAMS = [
    "in today's world", "it is important", "plays a crucial", "a wide range",
    "when it comes", "at its core", "in the realm", "not just a", "not merely a",
    "it's not just", "stands as a", "serves as a", "paving the way",
    "in a world", "worth noting that", "the landscape of", "a testament to",
    "without sacrificing the", "navigate the complexities", "here is why",
    "here's the thing",
]


def split_words(text: str) -> list[str]:
    cleaned = URL_RE.sub(" ", text)
    return WORD_RE.findall(cleaned)


def split_sentences(text: str) -> list[str]:
    stripped = re.sub(r"```[\s\S]*?```", " ", text)
    stripped = ABBREV_RE.sub(lambda m: m.group(0).replace(".", "<DOT>"), stripped)
    stripped = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", stripped)
    parts = re.split(r"(?<=[.!?])\s+|\n{2,}", stripped)
    result = []
    for p in parts:
        restored = p.replace("<DOT>", ".").strip()
        if split_words(restored):
            result.append(restored)
    return result


def compute_mtld(words: list[str], threshold: float = 0.72) -> float:
    if len(words) < 15:
        if not words:
            return 0.0
        return round((len({w.lower() for w in words}) / len(words)) * 100, 1)

    def run_dir(seq: list[str]) -> float:
        factors = 0.0
        count = 0
        seen: set[str] = set()
        for w in seq:
            seen.add(w.lower())
            count += 1
            if (len(seen) / count) <= threshold:
                factors += 1.0
                seen.clear()
                count = 0
        if count > 0:
            ttr = len(seen) / count
            factors += max(0.0, min(1.0, (1.0 - ttr) / (1.0 - threshold)))
        return len(seq) if factors == 0 else len(seq) / factors

    fwd = run_dir(words)
    bwd = run_dir(list(reversed(words)))
    return round((fwd + bwd) / 2.0, 1)


def parse_voice_overrides(voice_path: Path | None) -> set[str]:
    overrides: set[str] = set()
    if not voice_path or not voice_path.exists():
        return overrides
    content = voice_path.read_text(encoding="utf-8", errors="ignore")
    for line in content.splitlines():
        if "OVERRIDE" in line and "`" in line:
            match = re.search(r"`([^`]+)`", line)
            if match:
                overrides.add(match.group(1))
        elif ": active" in line.lower() and "`" in line:
            match = re.search(r"`([^`]+)`", line)
            if match:
                overrides.add(match.group(1))
    return overrides


def line_number_at(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1


def audit_text(
    text: str, genre: str = "articles", voice_overrides: set[str] | None = None
) -> dict[str, Any]:
    overrides = voice_overrides or set()
    matches: list[dict[str, Any]] = []

    for rule in RULES:
        if "genres" in rule and genre not in rule["genres"]:
            continue
        for m in rule["regex"].finditer(text):
            if rule["id"] == "defect-unanchored-multiplier":
                win = text[max(0, m.start() - 80) : min(len(text), m.end() + 100)]
                if BASELINE_WINDOW_RE.search(win):
                    continue
            matches.append(
                {
                    "ruleId": rule["id"],
                    "label": rule["label"],
                    "tier": rule["tier"],
                    "category": rule["category"],
                    "matchedText": m.group(0),
                    "line": line_number_at(text, m.start()),
                    "suggestion": rule["suggestion"],
                    "overriddenByVoice": rule["id"] in overrides,
                }
            )

    words = split_words(text)
    word_count = len(words)
    sentences = split_sentences(text)
    sent_lens = [len(split_words(s)) for s in sentences]
    mean_sent = sum(sent_lens) / len(sent_lens) if sent_lens else 0.0
    variance = (
        sum((n - mean_sent) ** 2 for n in sent_lens) / len(sent_lens)
        if len(sent_lens) > 1
        else 0.0
    )
    cv = math.sqrt(variance) / mean_sent if mean_sent > 0 else 0.0

    alpha_words = [w for w in words if re.search(r"[A-Za-z]", w)]
    mean_word_len = (
        sum(len(re.sub(r"[^A-Za-z]", "", w)) for w in alpha_words) / len(alpha_words)
        if alpha_words
        else 0.0
    )
    trailing_ing = len(TRAILING_ING_RE.findall(text))
    triplets = len(TRIPLET_RE.findall(text))
    nominalizations = len(NOMINALIZATION_RE.findall(text))
    mtld = compute_mtld(alpha_words)
    passives = len(PASSIVE_RE.findall(text))
    contractions = len(CONTRACTION_RE.findall(text))
    anchors = len(ANCHOR_RE.findall(text))
    low_burstiness_vapor = len(sentences) >= 4 and cv < 0.24 and anchors == 0

    active = [m for m in matches if not m["overriddenByVoice"]]
    hard_defects = [m for m in active if m["tier"] == "hard-defect"]
    if low_burstiness_vapor:
        hard_defects.append(
            {
                "ruleId": "defect-low-burstiness-vapor",
                "label": "Low-burstiness vapor (CV < 0.24 + zero anchors)",
                "tier": "hard-defect",
                "category": "defect",
                "matchedText": f"CV={round(cv, 2)}, anchors=0",
                "line": 1,
                "suggestion": "Vary sentence lengths and add at least one verifiable detail.",
                "overriddenByVoice": False,
            }
        )

    # EQ-Bench Slop Score (60% words + 25% antithesis + 15% trigrams)
    denom = max(word_count, 1)
    overused_hits = sum(1 for w in words if w.lower() in OVERUSED_WORDS)
    antithesis_hits = sum(1 for m in active if m["category"] == "antithesis")
    norm_text = " ".join(w.lower() for w in words)
    trigram_hits = sum(norm_text.count(tg) for tg in SLOP_TRIGRAMS)

    overused_score = min(100, round((overused_hits / denom) * 1000 * 4.5))
    antithesis_score = min(100, round((antithesis_hits / denom) * 1000 * 18))
    trigram_score = min(100, round((trigram_hits / denom) * 1000 * 8))
    eq_overall = round(overused_score * 0.6 + antithesis_score * 0.25 + trigram_score * 0.15)

    # 50-point Stop-Slop heuristic rubric
    runups = sum(
        1 for m in active if m["category"] in {"staged-runup", "bookend", "importance-flag"}
    )
    false_agency = sum(
        1 for m in active if m["category"] in {"false-agency", "copula-avoidance"}
    )
    sycophancy = sum(
        1 for m in active if m["category"] in {"sycophancy", "tradeoff-crutch"}
    )
    directness = max(1, min(10, round(10 - runups * 1.6 - false_agency * 0.9 - len(hard_defects) * 2)))
    rhythm = 8.0
    if len(sentences) >= 4:
        if cv < 0.24:
            rhythm -= 4
        elif cv < 0.35:
            rhythm -= 2
        elif 0.40 <= cv <= 0.72:
            rhythm += 1.5
    rhythm -= min(3.0, trailing_ing * 0.8) + min(2.0, max(0, triplets - 3) * 0.6)
    rhythm_int = max(1, min(10, round(rhythm)))

    trust = 8.0 + (1.0 if anchors >= 2 else (-3.0 if word_count >= 100 and anchors == 0 else 0.0))
    trust -= len(hard_defects) * 2.5 + sycophancy * 1.2
    trust_int = max(1, min(10, round(trust)))

    auth = max(1, min(10, round(9 - eq_overall / 18 + (0.8 if contractions > 0 else 0))))
    density = 8.5 - (2.5 if mean_word_len > 5.3 else (1.2 if mean_word_len > 5.1 else 0.0))
    density -= sum(1 for m in active if m["tier"] in {"1B", "3"}) * 0.8
    density_int = max(1, min(10, round(density)))
    rubric_total = directness + rhythm_int + trust_int + auth + density_int

    exit_code = 1 if hard_defects else 0
    return {
        "passed": len(hard_defects) == 0 and rubric_total >= 35 and eq_overall <= 45,
        "exitCode": exit_code,
        "genre": genre,
        "hardDefects": hard_defects,
        "warnings": [m for m in active if m["tier"] != "hard-defect"],
        "stylometrics": {
            "wordCount": word_count,
            "sentenceCount": len(sentences),
            "meanSentenceLength": round(mean_sent, 1),
            "burstinessCv": round(cv, 2),
            "meanWordLength": round(mean_word_len, 2),
            "trailingIngCount": trailing_ing,
            "tripletCount": triplets,
            "nominalizationPer1k": round((nominalizations / denom) * 1000, 1),
            "mtld": mtld,
            "agentlessPassivePer1k": round((passives / denom) * 1000, 1),
            "contractionRate": round((contractions / denom) * 100, 2),
            "concreteAnchorCount": anchors,
            "lowBurstinessVapor": low_burstiness_vapor,
        },
        "eqBenchSlop": {
            "overall": eq_overall,
            "overusedWordsScore": overused_score,
            "antithesisScore": antithesis_score,
            "trigramScore": trigram_score,
        },
        "rubric": {
            "total": rubric_total,
            "maxTotal": 50,
            "passing": rubric_total >= 35,
            "dimensions": {
                "directness": directness,
                "rhythm": rhythm_int,
                "trust": trust_int,
                "authenticity": auth,
                "density": density_int,
            },
        },
    }


def extract_facts(text: str) -> dict[str, Any]:
    quotes = [m.group(1) or m.group(2) for m in QUOTE_RE.finditer(text)]
    nn_pairs = []
    skip_nouns = {
        "and", "the", "for", "with", "from", "into", "that", "than", "over",
        "our", "your", "their", "his", "her", "its", "this", "these", "those",
        "was", "were", "are", "has", "had", "have", "will", "would", "could",
        "should", "may", "might", "can", "not", "but", "when", "where", "which",
        "while", "who", "all", "any", "out", "off", "also", "only", "still",
        "just", "even",
    }
    for m in NUMBER_NOUN_RE.finditer(text):
        num = m.group(1)
        noun = m.group(2).lower()
        is_year = bool(re.match(r"^(?:19|20)\d{2}$", num))
        if not is_year and noun not in skip_nouns:
            nn_pairs.append({"number": num, "noun": noun, "raw": m.group(0)})
    return {
        "wordCount": len(split_words(text)),
        "numbers": sorted(set(NUMBER_RE.findall(text))),
        "numberNounPairs": nn_pairs,
        "dates": sorted(set(DATE_RE.findall(text))),
        "quotes": sorted(set(q.strip() for q in quotes if q and len(q.strip()) >= 6)),
        "urls": sorted(set(URL_RE.findall(text))),
        "citations": sorted(set(CITATION_RE.findall(text))),
        "mergeTokens": sorted(set(MERGE_TOKEN_RE.findall(text))),
        "hedges": sorted(set(h.lower() for h in HEDGE_RE.findall(text))),
        "measurementCount": len(MEASUREMENT_RE.findall(text)),
        "attributionCount": len(ATTRIBUTION_RE.findall(text)),
    }


def verify_fact_lock(orig_text: str, rev_text: str, max_ratio: float = 1.25) -> dict[str, Any]:
    orig = extract_facts(orig_text)
    rev = extract_facts(rev_text)
    rev_lower = rev_text.lower()

    dropped_numbers = [n for n in orig["numbers"] if n.lower() not in rev_lower]
    added_numbers = [n for n in rev["numbers"] if n.lower() not in orig_text.lower()]
    dropped_dates = [d for d in orig["dates"] if d.lower() not in rev_lower]
    dropped_quotes = [q for q in orig["quotes"] if q not in rev_text]
    dropped_urls = [u for u in orig["urls"] if u not in rev_text]
    dropped_citations = [c for c in orig["citations"] if c.lower() not in rev_lower]
    dropped_merge = [t for t in orig["mergeTokens"] if t not in rev_text]

    violations: list[dict[str, Any]] = []
    ratio = round(rev["wordCount"] / orig["wordCount"], 2) if orig["wordCount"] > 0 else 1.0

    if orig["wordCount"] >= 15 and ratio > max_ratio:
        violations.append(
            {
                "invariant": "word-count-cap",
                "severity": "hard",
                "message": f"Length expanded {ratio}x ({rev['wordCount']} vs {orig['wordCount']}w), exceeding {max_ratio}x cap.",
            }
        )
    if dropped_merge:
        violations.append(
            {
                "invariant": "merge-token-altered",
                "severity": "hard",
                "message": f"Merge tokens altered/dropped: {', '.join(dropped_merge)}",
            }
        )
    if dropped_quotes:
        violations.append(
            {
                "invariant": "quote-altered",
                "severity": "hard",
                "message": f"{len(dropped_quotes)} verbatim quote(s) altered or dropped.",
            }
        )
    if dropped_numbers or dropped_dates or dropped_urls or dropped_citations:
        violations.append(
            {
                "invariant": "entity-loss",
                "severity": "hard",
                "message": "Locked numbers, dates, URLs, or citations dropped.",
                "details": dropped_numbers + dropped_dates + dropped_urls + dropped_citations,
            }
        )
    if orig["attributionCount"] > 0 and rev["attributionCount"] == 0 and rev["measurementCount"] > orig["measurementCount"]:
        violations.append(
            {
                "invariant": "measurement-vs-claim",
                "severity": "hard",
                "message": "Attributed claim converted into direct measurement.",
            }
        )
    if orig["hedges"] and not rev["hedges"]:
        violations.append(
            {
                "invariant": "last-hedge-dropped",
                "severity": "hard",
                "message": f"Last qualifying hedge stripped (source had: {', '.join(orig['hedges'][:4])}).",
            }
        )
    if (
        len(CRITICISM_NEG_RE.findall(orig_text)) >= 2
        and len(CRITICISM_NEG_RE.findall(rev_text)) == 0
        and len(CRITICISM_POS_RE.findall(rev_text)) > len(CRITICISM_POS_RE.findall(orig_text))
    ):
        violations.append(
            {
                "invariant": "criticism-inverted",
                "severity": "hard",
                "message": "Critical/negative findings appear inverted into positive claims.",
            }
        )

    detached = []
    for pair in orig["numberNounPairs"]:
        num = pair["number"]
        noun = pair["noun"]
        if num in rev_text:
            idx = rev_lower.find(num.lower())
            nearby = rev_lower[max(0, idx - 35) : idx + 45]
            if noun[:4] not in nearby:
                detached.append(pair["raw"])
    if detached:
        violations.append(
            {
                "invariant": "number-noun-detached",
                "severity": "hard",
                "message": f"Number detached from measured noun: {', '.join(detached)}",
            }
        )

    has_hard = any(v["severity"] == "hard" for v in violations)
    return {
        "passed": not has_hard,
        "exitCode": 1 if has_hard else 0,
        "originalWordCount": orig["wordCount"],
        "revisedWordCount": rev["wordCount"],
        "lengthRatio": ratio,
        "maxLengthRatio": max_ratio,
        "droppedNumbers": dropped_numbers,
        "addedNumbers": added_numbers,
        "droppedDates": dropped_dates,
        "droppedQuotes": dropped_quotes,
        "droppedUrls": dropped_urls,
        "droppedCitations": dropped_citations,
        "droppedMergeTokens": dropped_merge,
        "violations": violations,
    }


def to_sarif(report: dict[str, Any], target_uri: str) -> dict[str, Any]:
    results = []
    for item in report["hardDefects"] + report["warnings"]:
        results.append(
            {
                "ruleId": item["ruleId"],
                "level": "error" if item["tier"] == "hard-defect" else "warning",
                "message": {"text": f"{item['label']}: {item['suggestion']}"},
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {"uri": target_uri},
                            "region": {"startLine": item["line"]},
                        }
                    }
                ],
            }
        )
    return {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "slopdeath-gate",
                        "version": "0.1.0",
                    }
                },
                "results": results,
            }
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        prog="gate.py",
        description="Slopdeath offline zero-dependency anti-slop & Fact-Lock verifier.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_audit = sub.add_parser("audit", help="Audit a markdown/text file or stdin")
    p_audit.add_argument("file", nargs="?", help="Path to text file (or omit for stdin)")
    p_audit.add_argument(
        "--genre",
        default="articles",
        choices=["scripts", "articles", "replies", "comments", "copy", "fiction"],
    )
    p_audit.add_argument("--voice", type=Path, help="Path to voice-dna.md for overrides")
    p_audit.add_argument("--json", action="store_true", dest="as_json")
    p_audit.add_argument("--sarif", action="store_true", dest="as_sarif")

    p_verify = sub.add_parser("verify", help="Verify Fact-Lock + audit on original vs revised")
    p_verify.add_argument("--orig", type=Path, required=True, help="Original source file")
    p_verify.add_argument("--revised", type=Path, required=True, help="Revised output file")
    p_verify.add_argument(
        "--genre",
        default="articles",
        choices=["scripts", "articles", "replies", "comments", "copy", "fiction"],
    )
    p_verify.add_argument("--max-ratio", type=float, default=1.25)
    p_verify.add_argument("--voice", type=Path)
    p_verify.add_argument("--json", action="store_true", dest="as_json")

    args = parser.parse_args()
    overrides = parse_voice_overrides(args.voice)

    if args.command == "audit":
        if args.file:
            text = Path(args.file).read_text(encoding="utf-8")
            uri = args.file
        else:
            text = sys.stdin.read()
            uri = "stdin"
        report = audit_text(text, genre=args.genre, voice_overrides=overrides)
        if args.as_sarif:
            print(json.dumps(to_sarif(report, uri), indent=2))
        elif args.as_json:
            print(json.dumps(report, indent=2))
        else:
            s = report["stylometrics"]
            print(
                f"Slopdeath Gate [{report['genre']}] — "
                f"{'PASS' if report['passed'] else 'NEEDS WORK'} (exit={report['exitCode']})"
            )
            print(
                f"  Words: {s['wordCount']} | CV: {s['burstinessCv']} | "
                f"WordLen: {s['meanWordLength']} | EQ-Slop: {report['eqBenchSlop']['overall']}/100 | "
                f"Rubric: {report['rubric']['total']}/50"
            )
            for d in report["hardDefects"]:
                print(f"  [HARD L{d['line']}] {d['label']}: {d['matchedText']} -> {d['suggestion']}")
            for w in report["warnings"][:10]:
                print(f"  [{w['tier']} L{w['line']}] {w['label']}: {w['matchedText']}")
        return int(report["exitCode"])

    orig_text = args.orig.read_text(encoding="utf-8")
    rev_text = args.revised.read_text(encoding="utf-8")
    fact_diff = verify_fact_lock(orig_text, rev_text, max_ratio=args.max_ratio)
    audit = audit_text(rev_text, genre=args.genre, voice_overrides=overrides)
    exit_code = 1 if (fact_diff["exitCode"] == 1 or audit["exitCode"] == 1) else 0
    payload = {"exitCode": exit_code, "factLock": fact_diff, "audit": audit}

    if args.as_json:
        print(json.dumps(payload, indent=2))
    else:
        print(
            f"Slopdeath Verify [{args.genre}] — "
            f"Fact-Lock: {'PASS' if fact_diff['passed'] else 'FAIL'} "
            f"(ratio {fact_diff['lengthRatio']}x/{fact_diff['maxLengthRatio']}x) | "
            f"Rubric: {audit['rubric']['total']}/50 | EQ-Slop: {audit['eqBenchSlop']['overall']}/100"
        )
        for v in fact_diff["violations"]:
            print(f"  [{v['severity'].upper()}] {v['invariant']}: {v['message']}")
        for d in audit["hardDefects"]:
            print(f"  [HARD L{d['line']}] {d['label']}: {d['matchedText']}")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
