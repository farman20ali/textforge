import { extractFormFields, resolveInitialFormValue } from './FormSchema';
import { EvalScope, evaluateTemplateLogic } from './SafeTemplateEvaluator';

export interface PlaceholderResolutionResult {
  text: string;
  cursorIndex?: number; // index within final text where cursor should land
}

export interface PlaceholderContext {
  config?: any;
  now?: Date;
  variablesMap?: Record<string, string>; // case-insensitive keys
  formValues?: Record<string, string>;
  clipboard?: string;
  selection?: string;
  page?: {
    title?: string;
    url?: string;
  };
  snippets?: Array<{ shortcut: string; content: string }>;
  _depth?: number;
  _visitedShortcuts?: Set<string>;
}

const MAX_SNIPPET_DEPTH = 5;
const MAX_NESTED_PASSES = 6;

export function hasClipboardPlaceholder(content: string): boolean {
  if (!content || typeof content !== 'string') return false;
  return /{{\s*clipboard\s*}}/i.test(content);
}

export function isValidPlaceholderToken(innerRaw: string): boolean {
  const inner = String(innerRaw || '').trim();
  if (!inner) return false;
  if (
    /^(date|time|datetime|now|uuid|cursor|clipboard|selection|page:title|page:url|else|endif|endrepeat|index|index1)$/i.test(
      inner
    )
  ) {
    return true;
  }
  if (
    /^(date|time|datetime|uppercase|lowercase|capitalize|random|snippet|form|if|elseif|elif|repeat|calc):/i.test(
      inner
    )
  ) {
    return true;
  }
  if (/^=(?!=)/.test(inner)) return true;
  if (/^(var:|config:)/i.test(inner)) return true;
  return false;
}

/**
 * Resolves placeholders, interactive form values, and safe logic/math inside snippet content.
 */
export class PlaceholderResolver {
  private varPromptCache = new Map<string, string>();
  private persistentVars: Record<string, string> = {};
  private snippetsMap: Record<string, string> = {};

  setPersistentVariables(vars: { name: string; value: string }[]) {
    const map: Record<string, string> = {};
    for (const v of vars) {
      map[v.name.toLowerCase()] = v.value;
    }
    this.persistentVars = map;
  }

  setSnippets(snippets: Array<{ shortcut: string; content: string }>) {
    const map: Record<string, string> = {};
    for (const s of snippets || []) {
      if (s?.shortcut) {
        map[s.shortcut.toLowerCase()] = s.content;
      }
    }
    this.snippetsMap = map;
  }

  resolve(raw: string, context: PlaceholderContext = {}): PlaceholderResolutionResult {
    if (!raw || typeof raw !== 'string') return { text: raw };
    const now = context.now || new Date();

    // Build normalized form values map (explicit values override defaults)
    const formValues: Record<string, string> = {};
    if (context.formValues) {
      for (const [k, v] of Object.entries(context.formValues)) {
        formValues[k.toLowerCase()] = String(v ?? '');
      }
    }
    for (const field of extractFormFields(raw)) {
      if (!Object.prototype.hasOwnProperty.call(formValues, field.key)) {
        formValues[field.key] = resolveInitialFormValue(field, undefined, now);
      }
    }

    // Build evaluation scope for {{if:...}}, {{repeat:...}}, {{calc:...}}, {{=...}}
    const scope = this.buildEvalScope(context, formValues);

    // Pass 1: Resolve data/value tokens (supports nested {{...}} inside transforms/logic)
    let text = raw;
    for (let pass = 0; pass < MAX_NESTED_PASSES; pass++) {
      let changed = false;
      const next = text.replace(/{{\s*([^{}]+?)\s*}}/g, (full, inner, offset, source) => {
        const resolved = this.resolveDataToken(inner, context, formValues, now);
        if (resolved === undefined) return full;
        const formatted = this.formatForEnclosingLogicTag(resolved, source, offset);
        if (formatted !== full) changed = true;
        return formatted;
      });
      text = next;
      if (!changed) break;
    }

    // Pass 2: Safe logic & math ({{if:...}}, {{repeat:...}}, {{calc:...}}, {{=...}})
    text = evaluateTemplateLogic(text, scope);

    // Pass 3: Text transforms ({{uppercase:...}}, {{lowercase:...}}, {{capitalize:...}})
    for (let pass = 0; pass < MAX_NESTED_PASSES; pass++) {
      let changed = false;
      const next = text.replace(/{{\s*([^{}]+?)\s*}}/g, (full, inner) => {
        const resolved = this.resolveTransformToken(inner);
        if (resolved === undefined) return full;
        changed = true;
        return resolved;
      });
      text = next;
      if (!changed) break;
    }

    // Pass 4: Extract first {{cursor}} position and strip cursor markers
    let cursorIndex: number | undefined;
    const cursorPattern = /{{\s*cursor\s*}}/gi;
    let offset = 0;
    let result = text;
    let match: RegExpExecArray | null;
    while ((match = cursorPattern.exec(text)) !== null) {
      const idx = match.index + offset;
      if (cursorIndex === undefined) {
        cursorIndex = idx;
      }
      result = result.slice(0, idx) + result.slice(idx + match[0].length);
      offset -= match[0].length;
    }

    return { text: result, cursorIndex };
  }

  private formatForEnclosingLogicTag(resolved: string, source: string, tokenOffset: number): string {
    const stack: number[] = [];
    for (let i = 0; i < tokenOffset; i++) {
      if (source[i] === '{' && source[i + 1] === '{') {
        stack.push(i);
        i++;
      } else if (source[i] === '}' && source[i + 1] === '}') {
        if (stack.length > 0) stack.pop();
        i++;
      }
    }
    if (stack.length === 0) return resolved;
    const openIdx = stack[stack.length - 1];
    const prefix = source.slice(openIdx + 2, tokenOffset);
    const trimmedPrefix = prefix.trimStart().toLowerCase();
    const isLogicTag =
      trimmedPrefix.startsWith('if:') ||
      trimmedPrefix.startsWith('elseif:') ||
      trimmedPrefix.startsWith('elif:') ||
      trimmedPrefix.startsWith('repeat:') ||
      trimmedPrefix.startsWith('calc:') ||
      trimmedPrefix.startsWith('=');
    if (!isLogicTag) return resolved;

    // Count unescaped quotes before tokenOffset inside the logic header to check if already quoted
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < prefix.length; i++) {
      const ch = prefix[i];
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"' && !inSingle) inDouble = !inDouble;
      else if (ch === "'" && !inDouble) inSingle = !inSingle;
    }
    if (inSingle || inDouble) {
      return resolved.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, "\\'");
    }

    const trimmedVal = resolved.trim();
    if (/^-?\d+(\.\d+)?$/.test(trimmedVal) || /^(true|false)$/i.test(trimmedVal)) {
      return trimmedVal.toLowerCase() === 'true' || trimmedVal.toLowerCase() === 'false'
        ? trimmedVal.toLowerCase()
        : trimmedVal;
    }
    return JSON.stringify(resolved);
  }

  private buildEvalScope(
    context: PlaceholderContext,
    formValues: Record<string, string>
  ): EvalScope {
    const scope: EvalScope = {};
    for (const [k, v] of Object.entries(this.persistentVars)) {
      scope[k] = v;
    }
    if (context.variablesMap) {
      for (const [k, v] of Object.entries(context.variablesMap)) {
        scope[k.toLowerCase()] = v;
      }
    }
    for (const [k, v] of Object.entries(formValues)) {
      scope[k] = v;
    }
    scope.clipboard = context.clipboard ?? '';
    scope.selection = context.selection ?? '';
    return scope;
  }

  private resolveTransformToken(token: string): string | undefined {
    const lower = token.toLowerCase();
    if (lower.startsWith('uppercase:')) {
      return token.slice('uppercase:'.length).trim().toUpperCase();
    }
    if (lower.startsWith('lowercase:')) {
      return token.slice('lowercase:'.length).trim().toLowerCase();
    }
    if (lower.startsWith('capitalize:')) {
      const val = token.slice('capitalize:'.length).trim();
      return val ? val.charAt(0).toUpperCase() + val.slice(1).toLowerCase() : '';
    }
    return undefined;
  }

  private resolveDataToken(
    token: string,
    context: PlaceholderContext,
    formValues: Record<string, string>,
    now: Date
  ): string | undefined {
    const lower = token.toLowerCase();

    // Defer logic, math, transform, loop-index, and cursor tokens to later passes
    if (
      lower === 'cursor' ||
      lower === 'else' ||
      lower === 'endif' ||
      lower === 'endrepeat' ||
      lower === 'index' ||
      lower === 'index1' ||
      lower.startsWith('if:') ||
      lower.startsWith('elseif:') ||
      lower.startsWith('elif:') ||
      lower.startsWith('repeat:') ||
      lower.startsWith('calc:') ||
      /^=(?!=)/.test(lower) ||
      lower.startsWith('uppercase:') ||
      lower.startsWith('lowercase:') ||
      lower.startsWith('capitalize:')
    ) {
      return undefined;
    }

    if (lower.startsWith('date:')) {
      const spec = token.slice(token.indexOf(':') + 1).trim();
      return this.resolveDateSpec(spec, now, 'date');
    }
    if (lower.startsWith('time:')) {
      const fmt = token.slice(token.indexOf(':') + 1).trim();
      return this.formatWith(fmt, now, 'time');
    }
    if (lower.startsWith('datetime:')) {
      const spec = token.slice(token.indexOf(':') + 1).trim();
      return this.resolveDateSpec(spec, now, 'datetime');
    }

    switch (lower) {
      case 'date':
        return this.formatDate(now);
      case 'time':
        return this.formatTime(now);
      case 'datetime':
      case 'now':
        return now.toISOString();
      case 'uuid':
        return globalThis.crypto && 'randomUUID' in globalThis.crypto
          ? (globalThis.crypto as any).randomUUID()
          : 'uuid_' + Math.random().toString(36).slice(2, 12);
      case 'clipboard':
        return context.clipboard ?? '';
      case 'selection':
        return context.selection ?? '';
      case 'page:title':
        return context.page?.title ?? (typeof document !== 'undefined' ? document.title : '');
      case 'page:url':
        return (
          context.page?.url ?? (typeof location !== 'undefined' ? location.href : '')
        );
    }

    if (lower.startsWith('form:')) {
      const rawSpec = token.slice('form:'.length).trim();
      const fieldName = rawSpec.split('|')[0]?.trim().toLowerCase() || '';
      return Object.prototype.hasOwnProperty.call(formValues, fieldName)
        ? formValues[fieldName]
        : '';
    }

    if (lower.startsWith('random:')) {
      const list = token
        .slice('random:'.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length === 0) return '';
      return list[Math.floor(Math.random() * list.length)];
    }

    if (lower.startsWith('snippet:')) {
      const sc = token.slice('snippet:'.length).trim().toLowerCase();
      const depth = context._depth ?? 0;
      const visited = context._visitedShortcuts ?? new Set<string>();
      if (depth >= MAX_SNIPPET_DEPTH || visited.has(sc)) {
        return '';
      }
      let targetContent = this.snippetsMap[sc];
      if (targetContent === undefined && Array.isArray(context.snippets)) {
        targetContent =
          context.snippets.find((s) => s.shortcut.toLowerCase() === sc)?.content ?? '';
      }
      if (!targetContent) return '';
      const nextVisited = new Set(visited);
      nextVisited.add(sc);
      return this.resolve(targetContent, {
        ...context,
        formValues,
        _depth: depth + 1,
        _visitedShortcuts: nextVisited,
      }).text;
    }

    if (lower.startsWith('config:')) {
      const path = token.slice('config:'.length).trim();
      return this.getConfigPath(context.config, path) ?? '';
    }

    if (lower.startsWith('var:')) {
      const raw = token.slice('var:'.length).trim();
      const [namePart, defaultPart] = this.splitVar(raw);
      const key = namePart.toLowerCase();
      if (context.variablesMap && context.variablesMap[key] != null) {
        return context.variablesMap[key];
      }
      if (this.persistentVars[key] != null) return this.persistentVars[key];
      if (this.varPromptCache.has(key)) return this.varPromptCache.get(key)!;
      return defaultPart ?? '';
    }

    return undefined;
  }

  private resolveDateSpec(spec: string, now: Date, mode: 'date' | 'datetime'): string {
    const offsetMatch = /^([+-]\d+)([dwmy])(?::(.*))?$/i.exec(spec);
    if (!offsetMatch) {
      return this.formatWith(spec, now, mode);
    }

    const amount = parseInt(offsetMatch[1], 10);
    const unit = offsetMatch[2].toLowerCase();
    const fmt = (offsetMatch[3] || '').trim();
    const shifted = new Date(now.getTime());

    if (unit === 'd') shifted.setDate(shifted.getDate() + amount);
    else if (unit === 'w') shifted.setDate(shifted.getDate() + amount * 7);
    else if (unit === 'm') shifted.setMonth(shifted.getMonth() + amount);
    else if (unit === 'y') shifted.setFullYear(shifted.getFullYear() + amount);

    return this.formatWith(fmt, shifted, mode);
  }

  private splitVar(raw: string): [string, string | undefined] {
    const pipeIndex = raw.indexOf('|');
    if (pipeIndex === -1) return [raw.trim(), undefined];
    const name = raw.slice(0, pipeIndex).trim();
    const def = raw.slice(pipeIndex + 1).trim();
    return [name, def];
  }

  private getConfigPath(cfg: any, path: string): string | undefined {
    if (!cfg) return undefined;
    const parts = path.split('.');
    let cur: any = cfg;
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
        cur = cur[p];
      } else {
        return undefined;
      }
    }
    if (cur == null) return undefined;
    if (typeof cur === 'object') return JSON.stringify(cur);
    return String(cur);
  }

  private formatDate(d: Date): string {
    return [d.getFullYear(), this.pad(d.getMonth() + 1), this.pad(d.getDate())].join('-');
  }

  private formatTime(d: Date): string {
    return [this.pad(d.getHours()), this.pad(d.getMinutes())].join(':');
  }

  private pad(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  private formatWith(format: string, d: Date, mode: 'date' | 'time' | 'datetime'): string {
    if (!format) {
      return mode === 'date'
        ? this.formatDate(d)
        : mode === 'time'
          ? this.formatTime(d)
          : d.toISOString();
    }
    const hour24 = d.getHours();
    const hour12Raw = hour24 % 12 || 12;
    const map: Record<string, string> = {
      YYYY: String(d.getFullYear()),
      MMMM: this.monthName(d.getMonth(), false),
      MMM: this.monthName(d.getMonth(), true),
      MM: this.pad(d.getMonth() + 1),
      M: String(d.getMonth() + 1),
      DD: this.pad(d.getDate()),
      D: String(d.getDate()),
      HH: this.pad(hour24),
      hh: this.pad(hour12Raw),
      h: String(hour12Raw),
      mm: this.pad(d.getMinutes()),
      ss: this.pad(d.getSeconds()),
      A: hour24 < 12 ? 'AM' : 'PM',
      a: hour24 < 12 ? 'am' : 'pm',
    };
    return format.replace(/YYYY|MMMM|MMM|MM|M|DD|D|HH|hh|h|mm|ss|A|a/g, (t) => map[t] || t);
  }

  private monthName(idx: number, short: boolean): string {
    const monthsShort = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const monthsLong = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    return short ? monthsShort[idx] : monthsLong[idx];
  }
}
