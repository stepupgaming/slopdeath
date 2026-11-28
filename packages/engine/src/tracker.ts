import type {
  SlopTrackerEntry,
  SlopTrackerState,
} from "@workspace/engine/types";

const TRACKED_ATTRACTOR_NAMES = [
  "Elara",
  "Kael",
  "Elias",
  "Lyra",
  "Aria",
  "Thorne",
  "Vance",
  "Seraphina",
  "Aurelia",
  "Elena",
  "Marcus",
  "Liam",
  "Maya",
];

const HOOK_REGEX =
  /^(?:here(?:'s| is) (?:why|the thing|what nobody tells you)|in today(?:'s|s) (?:world|video|episode)|have you ever wondered|what if i told you|the truth is|most people think|let(?:'s| us) talk about)/gim;

const METAPHOR_REGEX =
  /\b(?:double-edged sword|silver bullet|north star|tip of the iceberg|canary in the coal mine|house of cards|swiss army knife|black box|silent killer|hidden tax|secret sauce|moving target|boiling the ocean)\b/gi;

const REPLACEMENT_CANDIDATE_REGEX =
  /\b(?:in practice|the catch is|turns out|put simply|to be fair|the real issue|at the end of the day|worth noting|crucially|quietly|fundamentally|genuinely)\b/gi;

export function createSlopTrackerState(): SlopTrackerState {
  return {
    documentsProcessed: 0,
    entries: [],
  };
}

function upsertEntry(
  map: Map<string, SlopTrackerEntry>,
  key: string,
  kind: SlopTrackerEntry["kind"],
  docId: string,
  now: string,
  flagThreshold: number
): void {
  const norm = `${kind}:${key.toLowerCase()}`;
  const existing = map.get(norm);
  if (existing) {
    const docIds = existing.docIds.includes(docId)
      ? existing.docIds
      : [...existing.docIds, docId];
    const count = existing.count + 1;
    map.set(norm, {
      ...existing,
      count,
      docIds,
      lastSeen: now,
      flagged: docIds.length >= flagThreshold || count >= flagThreshold + 1,
    });
  } else {
    map.set(norm, {
      key,
      kind,
      count: 1,
      docIds: [docId],
      lastSeen: now,
      flagged: false,
    });
  }
}

export function trackDocumentInSlopTracker(
  state: SlopTrackerState,
  docId: string,
  text: string
): { state: SlopTrackerState; newAlerts: SlopTrackerEntry[] } {
  const now = new Date().toISOString();
  const map = new Map<string, SlopTrackerEntry>();
  for (const entry of state.entries) {
    map.set(`${entry.kind}:${entry.key.toLowerCase()}`, entry);
  }

  const prevFlagged = new Set(
    state.entries
      .filter((e) => e.flagged)
      .map((e) => `${e.kind}:${e.key.toLowerCase()}`)
  );

  for (const name of TRACKED_ATTRACTOR_NAMES) {
    const regex = new RegExp(`\\b${name}\\b`, "g");
    if (regex.test(text)) {
      upsertEntry(map, name, "name", docId, now, 2);
    }
  }

  for (const hook of text.match(HOOK_REGEX) ?? []) {
    upsertEntry(map, hook.trim(), "hook", docId, now, 2);
  }

  for (const metaphor of text.match(METAPHOR_REGEX) ?? []) {
    upsertEntry(map, metaphor.toLowerCase(), "metaphor", docId, now, 2);
  }

  // Unslop 3-Document Replacement Tics Rule: flag any substitute phrase across >= 3 docs
  const uniqueTics = new Set(
    (text.match(REPLACEMENT_CANDIDATE_REGEX) ?? []).map((t) => t.toLowerCase())
  );
  for (const tic of uniqueTics) {
    upsertEntry(map, tic, "replacement-tic", docId, now, 3);
  }

  const entries = [...map.values()].sort((a, b) => {
    if (a.flagged !== b.flagged) {
      return a.flagged ? -1 : 1;
    }
    return b.docIds.length - a.docIds.length || b.count - a.count;
  });

  const newAlerts = entries.filter(
    (e) => e.flagged && !prevFlagged.has(`${e.kind}:${e.key.toLowerCase()}`)
  );

  return {
    state: {
      documentsProcessed: state.documentsProcessed + 1,
      entries,
    },
    newAlerts,
  };
}

export function getBoltzmannAvoidanceList(state: SlopTrackerState): string[] {
  return state.entries
    .filter((e) => e.flagged || e.docIds.length >= 2)
    .slice(0, 15)
    .map(
      (e) =>
        `${e.key} (${e.kind}, seen in ${e.docIds.length} docs — penalty weight ${(1 - Math.exp(-e.docIds.length * 0.65)).toFixed(2)})`
    );
}
