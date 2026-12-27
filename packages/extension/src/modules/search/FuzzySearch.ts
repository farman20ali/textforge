/**
 * Deterministic, zero-dependency fuzzy search for snippets (Phase 1 A2/A3).
 */

export function fuzzyMatchScore(rawQuery: string, rawTarget: string): number {
  const query = String(rawQuery || '').trim().toLowerCase();
  const target = String(rawTarget || '').toLowerCase();
  if (!query || !target) return 0;

  if (target === query) return 1000;
  if (target.startsWith(query)) return 800 - Math.min(200, target.length - query.length);

  const subIdx = target.indexOf(query);
  if (subIdx !== -1) {
    return 500 - Math.min(250, subIdx * 2);
  }

  // Ordered subsequence fuzzy match (requires at least 2 chars to avoid noisy single-char hits)
  if (query.length < 2) return 0;

  let qIdx = 0;
  let score = 0;
  let consecutive = 0;
  let firstMatchIdx = -1;
  let lastMatchIdx = -1;

  for (let tIdx = 0; tIdx < target.length && qIdx < query.length; tIdx++) {
    if (target[tIdx] === query[qIdx]) {
      if (firstMatchIdx === -1) firstMatchIdx = tIdx;
      const isBoundary =
        tIdx === 0 || /[\s_\-./:]/.test(target[tIdx - 1]);
      consecutive = lastMatchIdx === tIdx - 1 ? consecutive + 1 : 1;
      score += 12 + consecutive * 6 + (isBoundary ? 10 : 0);
      lastMatchIdx = tIdx;
      qIdx++;
    }
  }

  if (qIdx < query.length) return 0;

  const span = lastMatchIdx - firstMatchIdx + 1;
  const maxAllowedSpan = Math.max(query.length * 4, query.length + 10);
  if (span > maxAllowedSpan) return 0;

  return Math.max(1, score - (span - query.length));
}

export interface SearchableSnippet {
  shortcut?: string;
  content?: string;
  description?: string;
  tags?: string[];
  usageCount?: number;
}

export function scoreSnippetMatch(snippet: SearchableSnippet, query: string): number {
  const q = String(query || '').trim();
  if (!q) return 1;

  const shortcutScore = fuzzyMatchScore(q, snippet.shortcut || '') * 3;
  const descScore = fuzzyMatchScore(q, snippet.description || '') * 1.5;
  const tagScore = Array.isArray(snippet.tags)
    ? Math.max(0, ...snippet.tags.map((t) => fuzzyMatchScore(q, t) * 2))
    : 0;
  const contentScore = fuzzyMatchScore(q, snippet.content || '');

  const best = Math.max(shortcutScore, tagScore, descScore, contentScore);
  if (best <= 0) return 0;

  return best + Math.min(25, (snippet.usageCount || 0) * 0.1);
}

export function searchSnippets<T extends SearchableSnippet>(snippets: T[], query: string): T[] {
  const q = String(query || '').trim();
  if (!q) return [...snippets];

  return snippets
    .map((item) => ({ item, score: scoreSnippetMatch(item, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
