import type { GenreId, GenrePlaybook } from "@workspace/engine/types";

export const GENRE_PLAYBOOKS: Record<GenreId, GenrePlaybook> = {
  scripts: {
    id: "scripts",
    name: "Script Writing (YouTube, Podcasts & Dialogue)",
    shortName: "Scripts",
    tagline: "Write for the ear using oral parataxis, not written-page syntax.",
    primaryFailureMode:
      "Page-written nested clauses (18–24w/sentence), cliché hooks, TTS double-trap, symmetric host ping-pong.",
    targetCadence:
      "8–14 words spoken (12–18w TTS, one idea per sentence); ~130 WPM (~1,300w / 10-min video; 150–220w / 60s Short).",
    mandatoryHumanInput:
      "Hand-written <15s hook, original test/build/footage or real opinion, and mandatory read-aloud stumble pass.",
    layerEmphasis:
      "Block-split editing (Hook / Body / Sponsor / Outro) + oral syntax pass + read-aloud stumble audit.",
    dominantRiskVector:
      "Audience retention collapse in first 15s and YouTube Partner Program inauthentic-content demonetization.",
    targetBurstiness: [0.42, 0.72],
    targetWordLength: [4.2, 4.85],
    maxWordsPerSentence: 18,
    preferredOpeners: [
      "So",
      "Look,",
      "Here's the catch:",
      "Wait—",
      "Step two:",
    ],
    hardRules: [
      "Split Hook, Body, Sponsor Read, and Outro before editing so approved sponsor copy stays untouched.",
      "Delete every word before the first concrete fact, confession, or contrarian claim; hook must clock under 15 seconds aloud.",
      "Use parataxis (short clauses joined by and/but/so) and natural contractions (it's, don't, you'll).",
      "In two-host scripts, break ping-pong symmetry with unequal turn lengths, genuine pushback, and short interruptions ('Wait—seriously?', 'Hold on').",
      "Replace neutral 'pros and cons to both' outros with a committed verdict.",
    ],
    doList: [
      "Keep one idea per breath unit (8–14 words live, 12–18 words TTS).",
      "Use spoken signposts ('Okay, step two', 'So what changed?').",
      "Mark clean delivery cues ([pause], [slow]) sparingly.",
      "Audition TTS at 1.0× and 1.25× speed and rewrite any stumble.",
    ],
    dontList: [
      "Never open with 'Have you ever wondered...', 'In today's video...', or 'What if I told you...'.",
      "Never use written connectives ('Furthermore', 'Moreover', 'As mentioned above').",
      "Never include fake cliffhangers or restated transitions ('Now let's move on to...').",
    ],
    checklist: [
      "Hook lands first concrete fact or stake under 15 seconds aloud",
      "Zero written-page nested sub-clauses or 'Furthermore/Moreover'",
      "Sponsor read isolated and Fact-Locked",
      "Multi-speaker turns are asymmetric with real pushback (if dialogue)",
      "Read aloud at delivery speed with zero double-stumbles",
    ],
    sampleBad:
      "Have you ever wondered why your database queries suddenly slow down? In today's video, we will explore the intricate landscape of PostgreSQL indexing, highlighting the crucial role of B-trees without sacrificing write throughput.",
    sampleGood:
      "One missing index cost us 14 seconds per checkout last Tuesday. We didn't rewrite the app. We added six lines of SQL and watched p99 drop to 42 milliseconds. Let's look at why Postgres ignored the first index we tried.",
  },
  articles: {
    id: "articles",
    name: "Articles, Blogs, Technical Posts & Academic Manuscripts",
    shortName: "Articles",
    tagline: "Break SlopShape symmetry, Argument Collapse, and Latinate bloat.",
    primaryFailureMode:
      "Tell-it-three-times summary recaps (77% AI vs 12% human), repeated debate arguments (96.6%), heavy word length (5.2–5.7 chars), hallucinated citations.",
    targetCadence:
      "Burstiness CV 0.40–0.70; ~4.90–4.95 chars/word; asymmetric sections (60% budget on hardest claim); zero recap endings.",
    mandatoryHumanInput:
      "Narrow situated thesis, at least 1 firsthand practitioner example or dead end, and verified citations/numbers.",
    layerEmphasis:
      "25/50/25 split + Sepia Architecture→Discourse→Surface + Sloptrim Fact-Lock + Dislop lint (+ Best-of-N if screened).",
    dominantRiskVector:
      "Pangram 4.1, GPTZero 5.0, Turnitin bypasser detector, SlopShape structural detection, SEO slop drop, arXiv 1-year bans.",
    targetBurstiness: [0.4, 0.7],
    targetWordLength: [4.75, 5.1],
    maxWordsPerSentence: 32,
    preferredOpeners: ["When", "Most", "After", "In 2026,", "But"],
    hardRules: [
      "Deliver the core answer or situated thesis within the first 150–200 words (H.E.A.R.T.).",
      "Never end by summarizing your own thesis ('In conclusion', 'Ultimately'). Close on a concrete implication, scene, or stop when the last evidence lands.",
      "Break democratic attention allocation: spend ~60% of word budget on the hardest claim and compress minor points to one crisp sentence.",
      "For technical blogs: open at the failure mode, document one real dead end, bind every benchmark to exact hardware/dataset.",
      "For academic manuscripts: lock every citation/number verbatim, retain single honest scientific hedges ('suggests', 'risk of'), and NEVER use black-box commercial 'bypassers'.",
    ],
    doList: [
      "Keep human quotations ragged and spoken rather than smoothing them into uniform house prose.",
      "Repeat the clearest technical noun instead of cycling synonyms ('elegant variation').",
      "Commit to a genuine stance instead of synthetic 'both sides' hedging.",
      "Keep natural passive voice when the system or artifact is the real subject.",
    ],
    dontList: [
      "Never open with 'In today's rapidly evolving landscape...' or 'In this guide, we will explore...'.",
      "Never stack trailing -ing participial commentary clauses ('..., underscoring the vital need...').",
      "Never drop the last epistemic hedge or alter any number, date, or citation.",
    ],
    checklist: [
      "Core answer / situated thesis appears in first 150–200 words",
      "Zero roadmap intro and zero thesis-recap conclusion",
      "At least one concrete firsthand dead end, number, or verified source",
      "100% Fact-Lock pass on numbers, dates, quotes, and citations",
      "Mean word length near ~4.95 chars and CV inside 0.40–0.70",
    ],
    sampleBad:
      "In this guide, we will explore how teams navigate the complexities of feature flags. Feature flags serve as a pivotal mechanism for safer deployments, empowering engineers to ship faster without sacrificing stability. Ultimately, adopting a holistic feature-flag strategy underscores the importance of modern DevOps.",
    sampleGood:
      "A stale feature flag took down billing for 22 minutes in April because nobody owned cleanup after launch. We cut our active flag count from 143 to 19 by attaching an expiration date to every PR that adds one—and letting CI fail if the flag outlives its milestone.",
  },
  replies: {
    id: "replies",
    name: "Workplace Emails, Slack/Teams & Interpersonal Replies",
    shortName: "Replies",
    tagline: "Zero workslop, zero scripted empathy, proportional length.",
    primaryFailureMode:
      "Workslop bloat, emoji bullet walls, scripted empathy backfire, 49% sycophancy bias, sincerity collapse on praise/apologies.",
    targetCadence:
      "Ultra-concise; answer in sentence one; length strictly proportional to stakes; plain conversational text.",
    mandatoryHumanInput:
      "Write praise, apologies, condolences, and sensitive feedback solo; supply exact ticket/account/project specifics.",
    layerEmphasis:
      "Skip heavy rewriting on <50w chats; strip consultant greetings/bullets; prime 'Wait a minute—' to break sycophancy when stress-testing pushback.",
    dominantRiskVector:
      "Colleague/manager trust cliff (wholly AI emails drop to 4.11/7), perceived laziness, CEO anti-workslop policies.",
    targetBurstiness: [0.35, 0.7],
    targetWordLength: [4.3, 4.95],
    maxWordsPerSentence: 22,
    preferredOpeners: ["Quick answer:", "Yes —", "No,", "Checked", "Wait —"],
    hardRules: [
      "Draw a hard human-only line on apologies, praise, congratulations, condolences, and hard relationship feedback (spell-check only).",
      "Never run 2-sentence Slack/Teams replies through an AI humanizer.",
      "Put the direct answer, decision, or ask in sentence one.",
      "Strip 'I hope this email finds you well', 'Let me know if you have any questions!', emoji bullet walls, and bold lead-ins.",
      "Never use scripted empathy ('I completely share your frustration') — name the concrete fix and timeline instead.",
    ],
    doList: [
      "Keep creating the message slower than reading it (no 5-paragraph answers to 1-line questions).",
      "Reference exact ticket IDs, dates, or file names so the reader knows you actually looked.",
      "Start pushback brainstorming with 'Wait a minute—' to counter chatbot agreeableness.",
    ],
    dontList: [
      "Never pad short updates into structured executive memos with bold headers.",
      "Never fake enthusiasm with stacked exclamation points.",
      "Never hide a 'no' inside three paragraphs of diplomatic cushioning.",
    ],
    checklist: [
      "Direct answer or decision appears in sentence 1",
      "No consultant greetings, sign-off filler, or bold-lead bullet walls",
      "Contains real ticket/project/date context",
      "If praise/apology/sensitive feedback: written solo by human",
      "Length matches the stakes (short question = short reply)",
    ],
    sampleBad:
      "I hope this email finds you well! Thank you for raising this important concern. I completely share your frustration with the timeline delay. Here are three key takeaways moving forward: • **Alignment:** Sync with engineering... Let me know if you have any questions!",
    sampleGood:
      "The migration slipped because staging hit a lock on `orders_idx` at 2pm. We're running the batched backfill tonight and targeting 10am Thursday for sign-off. Let me know if that blocks your Friday release.",
  },
  comments: {
    id: "comments",
    name: "Community Discourse (Reddit, Hacker News, LinkedIn & GitHub PRs)",
    shortName: "Comments",
    tagline:
      "Match native thread norms; engage one narrow point with zero broadcast voice.",
    primaryFailureMode:
      "Verbosity mismatch, 'Great point!' + bullet walls, LinkedIn 'Here's why' / arrow bullets / 'What do you think?', PR diff parroting.",
    targetCadence:
      "Short, uneven, pointed; match keyboard punctuation (- or -- on forums); zero hashtags or engagement-bait closers.",
    mandatoryHumanInput:
      "One unfakeable lived detail or narrow disagreement; ideally 10 prior comment examples (PE+SE conditioning).",
    layerEmphasis:
      "PE+SE exemplar matching + zero-preamble trim + GitHub file:line citation discipline.",
    dominantRiskVector:
      "Reddit/HN community call-outs (45–71% accused rate), LinkedIn 'Seems like AI slop' suppression (~40% reach drop), GitHub PR auto-closures.",
    targetBurstiness: [0.38, 0.75],
    targetWordLength: [4.3, 4.95],
    maxWordsPerSentence: 24,
    preferredOpeners: [
      "We hit this",
      "Small nit:",
      "The part that",
      "Disagree on",
    ],
    hardRules: [
      "Engage one narrow point from the parent post or diff; never write a mini-essay summarizing the whole thread.",
      "On Reddit/HN: drop 'Great point!', bullet lists for 1-line questions, summary closers, and performative clichés ('saying the quiet part out loud').",
      "On LinkedIn: kill 'Here's why', stacked 'Not X, it's Y', arrow/emoji bullets, hashtags, and 'What do you think?' bait; anchor in one lived detail.",
      "On GitHub PRs/issues: cite exact `file:line`, never parrot the git diff back in prose, cut reflex praise ('Great work!'), and match length to technical risk.",
      "Match casual keyboard punctuation when posting in forums (- or -- instead of formal em dashes unless your Voice DNA uses them).",
    ],
    doList: [
      "Take an actual position or share a concrete counterexample from your own work.",
      "Reply to comments in casual conversation voice, not broadcast 'post-voice'.",
      "Condition on 5–10 of your real past replies (PE+SE) when calibrating.",
    ],
    dontList: [
      "Never adopt the 'customer service mixed with philosophy major' diplomatic tone.",
      "Never append hashtags or engagement-bait questions.",
      "Never submit AI-padded PR descriptions or unverified bug reports.",
    ],
    checklist: [
      "Engages one specific point instead of summarizing the thread",
      "Zero validation openers ('Great point!') or engagement-bait closers",
      "Zero hashtags, arrow bullets, or 'Not X, it's Y' stacks",
      "GitHub reviews cite concrete file:line and avoid diff parroting",
      "Reads like a real peer typing in the thread",
    ],
    sampleBad:
      "Great point! You're right to point out that caching isn't just about speed—it's about system resilience. Here's why this matters: → Lower latency → Better UX → Reduced load. What do you think? #Engineering #DevOps",
    sampleGood:
      "We tried Redis in front of that exact query last winter and ended up ripping it out. Stale invalidations caused more support tickets than the 90ms Postgres lookup ever did. Covering index on `(tenant_id, created_at)` solved it with zero extra moving parts.",
  },
  copy: {
    id: "copy",
    name: "Conversion & Marketing Copy (Landing Pages, Ads & Outreach)",
    shortName: "Copy",
    tagline:
      "Proof-first customer voice with zero unanchored hype multipliers.",
    primaryFailureMode:
      "Floating multipliers ('10× faster' with no baseline), empty hype adjectives, repetitive single-angle variants, synthetic brand cheer.",
    targetCadence:
      "Punchy, concrete verbs, proof-first; must pass the 3-second coffee-table read-aloud test.",
    mandatoryHumanInput:
      "Raw unfiltered customer language from G2/Trustpilot/Reddit/support calls + verified before/after baselines.",
    layerEmphasis:
      "Multi-angle Verbalized Sampling (5–10 distinct hooks) + section-by-section drafting + Dislop reg-unanchored-multiplier gate.",
    dominantRiskVector:
      "Consumer trust collapse (39% overall / 54% Gen Z distrust heavy AI marketing) and low conversion.",
    targetBurstiness: [0.45, 0.78],
    targetWordLength: [4.3, 4.9],
    maxWordsPerSentence: 18,
    preferredOpeners: ["Cut", "Stop", "Built for", "Your team"],
    hardRules: [
      "Never publish a floating multiplier ('10× faster', '300% ROI') without a real before/after baseline and workload.",
      "Mine exact customer complaints and wording before drafting headlines or subheads.",
      "Draft landing pages section by section (Hero, Proof, Mechanism, Objection, CTA) rather than one giant prompt.",
      "Generate 5–10 genuinely different psychological angles (ROI, speed, anti-complexity, contrarian, customer story) via Verbalized Sampling instead of rephrasing one angle.",
      "Cut any line you would be embarrassed to say to a customer across a coffee table.",
    ],
    doList: [
      "Lead with specific measurable outcomes and honest scope limits.",
      "Name who the product is NOT for to build immediate credibility.",
      "Keep merge tokens like {{first_name}} 100% untouched under Fact-Lock.",
    ],
    dontList: [
      "Never use 'unlock', 'elevate', 'seamless', 'game-changer', 'transformative', or 'streamline'.",
      "Never promise 'without sacrificing' or 'best of both worlds'—name the real tradeoff.",
      "Never invent testimonials, logos, or case-study metrics.",
    ],
    checklist: [
      "Zero unanchored multipliers (every metric has a baseline/context)",
      "Zero Tier 1A hype words (unlock/elevate/seamless/transformative)",
      "Customer pain phrased in real buyer language, not feature-list jargon",
      "Every merge token ({{first_name}}) survived Fact-Lock verbatim",
      "Passes 3-second coffee-table read-aloud check",
    ],
    sampleBad:
      "Unlock the full potential of your data pipeline with our seamless, game-changing platform—10× faster analytics without sacrificing governance. Elevate your workflow today!",
    sampleGood:
      "Our SQL profiler cut nightly dbt runs from 47 minutes to 6 minutes on a 12TB Snowflake warehouse—without hiring a data platform team. If your warehouse is under 50GB, you probably don't need us yet.",
  },
  fiction: {
    id: "fiction",
    name: "Creative Fiction & Narrative Storytelling",
    shortName: "Fiction",
    tagline:
      "Break StoryScope narrative templates, somatic clichés, and attractor names.",
    primaryFailureMode:
      "Compulsive somatic body clichés (81% AI vs 38% human), explicit narrator moralizing (77%), zero subplots (79%), tidy acceptance endings (47%), attractor names (Elara/Kael/Elias).",
    targetCadence:
      "Nonlinear time, high burstiness, mixed explicit + behavioral emotion, open or morally ambivalent endings.",
    mandatoryHumanInput:
      "Real moral dilemma, character flaws/contradictions, and situated real-world sensory specifics.",
    layerEmphasis:
      "Sepia 3-Pass Fiction Protocol (Narrative Architecture → Emotion & Dialogue → Name/Cliché Hygiene) + SlopTracker + Tier 3 local sampler when available.",
    dominantRiskVector:
      "StoryScope structural detection (93.9% even after surface editing) and publisher/contest cancellations.",
    targetBurstiness: [0.48, 0.85],
    targetWordLength: [4.3, 4.9],
    maxWordsPerSentence: 30,
    preferredOpeners: ["By noon,", "She", "Nobody", "The kitchen"],
    hardRules: [
      "Pass 1 (Architecture): break linear clue-to-reveal plotting with chronological discontinuity (mid-action open, flashbacks, delayed disclosure) and weave at least one integrated subplot.",
      "Pass 1 (Ending): cut explicit narrator thematic commentary/morals; replace tidy internal-acceptance endings with open, unsettled, or ambivalent outcomes.",
      "Pass 2 (Emotion & Dialogue): purge somatic body-tic clichés (tightening chests, cold sweats, white knuckles, held breaths); mix plain emotion naming with sharp, non-lecturing dialogue.",
      "Pass 3 (Names & Clichés): run SlopTracker to reject attractor names (Elara, Kael, Elias, Lyra, Marcus Thorne) and avoid banlist ballooning.",
      "Make protagonist choices genuinely ambivalent rather than cleanly heroic.",
    ],
    doList: [
      "Let characters interrupt, misread each other, and change the subject.",
      "Anchor scenes in ordinary physical specifics rather than atmospheric 'ozone and rain'.",
      "Use Tier 3 sampling (min-p 0.05–0.1, temp 1.0–1.1, DRY, selective XTC) when drafting locally.",
    ],
    dontList: [
      "Never let characters deliver philosophical speeches explaining the story's theme.",
      "Never close a chapter with 'And in that moment, she realized...'.",
      "Never reuse attractor names or metaphors across stories.",
    ],
    checklist: [
      "Plot breaks linear clue-to-reveal cadence and carries at least one subplot",
      "Ending avoids tidy acceptance and narrator moralizing",
      "Zero somatic clichés (tightened chest, held breath, white knuckles)",
      "Dialogue stops before turning into thematic lectures",
      "Character names cleared by SlopTracker (no Elara/Kael/Elias attractors)",
    ],
    sampleBad:
      "Elara let out a breath she didn't know she was holding. Her chest tightened as cold sweat traced her spine, the scent of ozone and rain filling the alley. In that quiet moment, she realized true courage wasn't the absence of fear, but choosing to walk forward anyway.",
    sampleGood:
      "Marta locked the van twice because the passenger handle stuck in cold weather. She was furious—mostly at herself for taking Daniel's keys without checking the tank—and she didn't answer when his name lit up the dash.",
  },
};

export const GENRE_LIST: GenrePlaybook[] = [
  GENRE_PLAYBOOKS.scripts,
  GENRE_PLAYBOOKS.articles,
  GENRE_PLAYBOOKS.replies,
  GENRE_PLAYBOOKS.comments,
  GENRE_PLAYBOOKS.copy,
  GENRE_PLAYBOOKS.fiction,
];

export function detectGenreHeuristic(text: string): GenreId {
  const lower = text.toLowerCase();
  if (
    /\[pause\]|\[b-roll\]|\[cut\]|in today'?s video|subscribe|welcome back to the channel|sponsor read|\bhook:\b|\boutro:\b/i.test(
      text
    )
  ) {
    return "scripts";
  }
  if (
    /i hope this email|let me know if you|best regards|hi team|hey [a-z]+,|fyi|thanks,\s*\n/i.test(
      lower
    )
  ) {
    return "replies";
  }
  if (
    /\{\{[a-z_]+\}\}|book a demo|free trial|sign up|10x faster|roi|landing page|cta/i.test(
      lower
    )
  ) {
    return "copy";
  }
  if (
    /elara|kael|chest tightened|white knuckles|she whispered|he muttered|chapter \d/i.test(
      lower
    )
  ) {
    return "fiction";
  }
  if (
    text.length < 420 &&
    (/great point|file:|pr #|upvote|subreddit|what do you think\?|#[a-z]+/i.test(
      lower
    ) ||
      text.split(/\n/).length <= 3)
  ) {
    return "comments";
  }
  return "articles";
}
