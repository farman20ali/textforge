/**
 * Multi-format Snippet Importer & Exporter
 * Supports TextForge JSON, Text Blaze JSON exports, CSV, and Espanso YAML matches.
 */

export interface ImportedSnippetCandidate {
  shortcut: string;
  content: string;
  description?: string;
  tags?: string[];
  folder?: string;
  favorite?: boolean;
}

export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseCsvSnippets(csvText: string): ImportedSnippetCandidate[] {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const shortcutIdx = header.findIndex((h) => ['shortcut', 'trigger', 'abbreviation', 'name'].includes(h));
  const contentIdx = header.findIndex((h) => ['content', 'snippet', 'body', 'text', 'replace'].includes(h));
  const descIdx = header.findIndex((h) => ['description', 'label', 'notes'].includes(h));
  const tagsIdx = header.findIndex((h) => ['tags', 'tag'].includes(h));
  const folderIdx = header.findIndex((h) => ['folder', 'category', 'group'].includes(h));

  const hasHeader = shortcutIdx !== -1 && contentIdx !== -1;
  const startRow = hasHeader ? 1 : 0;
  const sIdx = hasHeader ? shortcutIdx : 0;
  const cIdx = hasHeader ? contentIdx : 1;

  const out: ImportedSnippetCandidate[] = [];
  for (let i = startRow; i < rows.length; i++) {
    const r = rows[i];
    const shortcut = (r[sIdx] || '').trim();
    const content = r[cIdx] ?? '';
    if (!shortcut || !content) continue;
    out.push({
      shortcut,
      content,
      description: descIdx !== -1 ? (r[descIdx] || '').trim() : '',
      tags:
        tagsIdx !== -1 && r[tagsIdx]
          ? r[tagsIdx]
              .split(/[;|,]/)
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      folder: folderIdx !== -1 && r[folderIdx] ? r[folderIdx].trim() : 'default',
    });
  }
  return out;
}

function unquoteYaml(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    const inner = trimmed.slice(1, -1);
    return trimmed.startsWith('"')
      ? inner.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      : inner.replace(/''/g, "'");
  }
  return trimmed;
}

export function parseEspansoYaml(yamlText: string): ImportedSnippetCandidate[] {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const out: ImportedSnippetCandidate[] = [];

  let currentTrigger = '';
  let currentReplace = '';
  let currentLabel = '';
  let inReplaceBlock = false;
  let blockIndent = 0;
  let blockLines: string[] = [];

  const flush = () => {
    if (inReplaceBlock) {
      currentReplace = blockLines.join('\n').replace(/\n+$/, '');
      inReplaceBlock = false;
      blockLines = [];
    }
    if (currentTrigger && currentReplace) {
      out.push({
        shortcut: currentTrigger.trim(),
        content: currentReplace,
        description: currentLabel,
        tags: ['espanso'],
        folder: 'imported',
      });
    }
    currentTrigger = '';
    currentReplace = '';
    currentLabel = '';
  };

  for (const rawLine of lines) {
    if (inReplaceBlock) {
      const indentMatch = rawLine.match(/^(\s*)(.*)$/);
      const indent = indentMatch ? indentMatch[1].length : 0;
      if (rawLine.trim() === '') {
        blockLines.push('');
        continue;
      }
      if (indent >= blockIndent && !rawLine.trimStart().startsWith('- ')) {
        blockLines.push(rawLine.slice(blockIndent));
        continue;
      }
      currentReplace = blockLines.join('\n').replace(/\n+$/, '');
      inReplaceBlock = false;
      blockLines = [];
    }

    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('- trigger:')) {
      flush();
      currentTrigger = unquoteYaml(line.slice('- trigger:'.length));
    } else if (line.startsWith('trigger:')) {
      currentTrigger = unquoteYaml(line.slice('trigger:'.length));
    } else if (line.startsWith('- replace:')) {
      flush();
      const val = line.slice('- replace:'.length).trim();
      if (val === '|' || val === '|-') {
        inReplaceBlock = true;
        blockIndent = rawLine.indexOf('- replace:') + 4;
      } else {
        currentReplace = unquoteYaml(val);
      }
    } else if (line.startsWith('replace:')) {
      const val = line.slice('replace:'.length).trim();
      if (val === '|' || val === '|-') {
        inReplaceBlock = true;
        blockIndent = rawLine.indexOf('replace:') + 2;
      } else {
        currentReplace = unquoteYaml(val);
      }
    } else if (line.startsWith('label:')) {
      currentLabel = unquoteYaml(line.slice('label:'.length));
    }
  }
  flush();
  return out;
}

export function parseJsonSnippets(jsonText: string): ImportedSnippetCandidate[] {
  const parsed = JSON.parse(jsonText);
  if (Array.isArray(parsed)) {
    return parsed
      .filter((s) => s && s.shortcut && s.content)
      .map((s) => ({
        shortcut: String(s.shortcut),
        content: String(s.content),
        description: s.description ? String(s.description) : '',
        tags: Array.isArray(s.tags) ? s.tags.map(String) : [],
        folder: s.folder ? String(s.folder) : 'default',
        favorite: Boolean(s.favorite),
      }));
  }

  // Text Blaze export format: { folders: [{ name, snippets: [{ shortcut, text, name }] }] }
  if (parsed && Array.isArray(parsed.folders)) {
    const out: ImportedSnippetCandidate[] = [];
    for (const folder of parsed.folders) {
      const folderName = folder?.name ? String(folder.name).toLowerCase() : 'imported';
      const items = Array.isArray(folder?.snippets) ? folder.snippets : [];
      for (const item of items) {
        const shortcut = item?.shortcut || item?.trigger;
        const content = item?.text ?? item?.content;
        if (shortcut && content) {
          out.push({
            shortcut: String(shortcut),
            content: String(content),
            description: item?.name ? String(item.name) : '',
            tags: ['textblaze'],
            folder: folderName,
          });
        }
      }
    }
    return out;
  }

  if (parsed && Array.isArray(parsed.snippets)) {
    return parseJsonSnippets(JSON.stringify(parsed.snippets));
  }

  throw new Error('Unrecognized JSON snippet format');
}

export function parseImportedSnippets(
  fileName: string,
  text: string
): ImportedSnippetCandidate[] {
  const lower = (fileName || '').toLowerCase();
  if (lower.endsWith('.csv')) {
    return parseCsvSnippets(text);
  }
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) {
    return parseEspansoYaml(text);
  }
  return parseJsonSnippets(text);
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeSnippetsToCsv(
  snippets: Array<{
    shortcut: string;
    content: string;
    description?: string;
    tags?: string[];
    folder?: string;
  }>
): string {
  const header = ['shortcut', 'content', 'description', 'tags', 'folder'].join(',');
  const rows = (snippets || []).map((s) =>
    [
      escapeCsvCell(s.shortcut),
      escapeCsvCell(s.content),
      escapeCsvCell(s.description || ''),
      escapeCsvCell((s.tags || []).join(';')),
      escapeCsvCell(s.folder || 'default'),
    ].join(',')
  );
  return [header, ...rows].join('\n') + '\n';
}
