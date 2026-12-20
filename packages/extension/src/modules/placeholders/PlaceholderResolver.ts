export interface PlaceholderResolutionResult {
  text: string;
  cursorIndex?: number; // index within final text where cursor should land
}

export interface PlaceholderContext {
  config?: any;
  now?: Date;
  variablesMap?: Record<string, string>; // case-insensitive keys
  page?: {
    title?: string;
    url?: string;
  };
  snippets?: Array<{ shortcut: string; content: string }>;
  _depth?: number;
  _visitedShortcuts?: Set<string>;
}

const MAX_SNIPPET_DEPTH = 5;

/**
 * Resolves placeholders inside snippet content.
 * Supported tokens:
 *  {{date}} / {{date:+7d}} / {{date:-2w:DD/MM/YYYY}} / {{date:YYYY-MM-DD}}
 *  {{time}} / {{time:HH:mm:ss}}
 *  {{datetime}} / {{now}} / {{datetime:YYYY-MM-DD HH:mm}}
 *  {{uuid}}
 *  {{cursor}}
 *  {{page:title}} / {{page:url}}
 *  {{random:opt1,opt2,opt3}}
 *  {{uppercase:text}} / {{lowercase:text}} / {{capitalize:text}}
 *  {{snippet:shortcut}}
 *  {{config:key.path}}
 *  {{var:name|Default Value}}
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
    let cursorIndex: number | undefined;
    let offset = 0;

    const pattern = /{{\s*([^{}]+?)\s*}}/g;
    let match: RegExpExecArray | null;
    let result = raw;

    while ((match = pattern.exec(raw)) !== null) {
      const full = match[0];
      const inner = match[1];
      const startInRaw = match.index;
      const currentIndexInResult = startInRaw + offset;

      const replacement = this.resolveToken(inner, context, now);
      if (replacement === null) {
        result =
          result.slice(0, currentIndexInResult) + result.slice(currentIndexInResult + full.length);
        offset -= full.length;
        if (inner.toLowerCase() === 'cursor' && cursorIndex === undefined) {
          cursorIndex = currentIndexInResult;
        }
      } else {
        result =
          result.slice(0, currentIndexInResult) +
          replacement +
          result.slice(currentIndexInResult + full.length);
        offset += replacement.length - full.length;
      }
    }

    return { text: result, cursorIndex };
  }

  private resolveToken(token: string, context: PlaceholderContext, now: Date): string | null {
    const lower = token.toLowerCase();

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
      case 'cursor':
        return null;
      case 'page:title':
        return context.page?.title ?? (typeof document !== 'undefined' ? document.title : '');
      case 'page:url':
        return (
          context.page?.url ?? (typeof location !== 'undefined' ? location.href : '')
        );
    }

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

    return '{{' + token + '}}';
  }

  private resolveDateSpec(spec: string, now: Date, mode: 'date' | 'datetime'): string {
    // Supports "+7d", "-2w", "+1m", "+1y", or "+7d:DD/MM/YYYY"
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
