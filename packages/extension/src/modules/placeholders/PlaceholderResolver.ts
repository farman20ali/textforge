export interface PlaceholderResolutionResult {
  text: string;
  cursorIndex?: number; // index within final text where cursor should land
}

export interface PlaceholderContext {
  config?: any;
  now?: Date;
  variablesMap?: Record<string,string>; // case-insensitive keys
}

/**
 * Resolves placeholders inside snippet content.
 * Supported tokens:
 *  {{date}} -> YYYY-MM-DD
 *  {{time}} -> HH:mm
 *  {{datetime}} / {{now}} -> ISO string
 *  {{uuid}} -> random UUID (fallback if crypto not available)
 *  {{cursor}} -> position cursor after expansion (removed from final text)
 *  {{config:key.path}} -> value from config object (dot path)
 *  {{var:name|Default Value}} -> variable with default
 *  {{var:name}} -> prompt user (window.prompt) if available, else leaves name blank
 */
export class PlaceholderResolver {
  private varPromptCache = new Map<string, string>();
  private persistentVars: Record<string,string> = {};

  setPersistentVariables(vars: { name: string; value: string }[]) {
    const map: Record<string,string> = {};
    for (const v of vars) {
      map[v.name.toLowerCase()] = v.value;
    }
    this.persistentVars = map;
  }

  resolve(raw: string, context: PlaceholderContext = {}): PlaceholderResolutionResult {
    if (!raw || typeof raw !== 'string') return { text: raw };
    const now = context.now || new Date();
    let cursorIndex: number | undefined;
    let offset = 0; // track index shifts due to replacements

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
        // Token removed (e.g., cursor). Adjust result and cursor index.
        result = result.slice(0, currentIndexInResult) + result.slice(currentIndexInResult + full.length);
        offset -= full.length;
        if (inner.toLowerCase() === 'cursor' && cursorIndex === undefined) {
          cursorIndex = currentIndexInResult; // where token started
        }
      } else {
        result = result.slice(0, currentIndexInResult) + replacement + result.slice(currentIndexInResult + full.length);
        offset += replacement.length - full.length;
      }
    }

    return { text: result, cursorIndex };
  }

  private resolveToken(token: string, context: PlaceholderContext, now: Date): string | null {
    const lower = token.toLowerCase();
    // Date/time with format pattern support e.g. date:YYYY/MM/DD or time:HH:mm:ss
    if (lower.startsWith('date:')) {
      const fmt = token.slice(token.indexOf(':') + 1).trim();
      return this.formatWith(fmt, now, 'date');
    }
    if (lower.startsWith('time:')) {
      const fmt = token.slice(token.indexOf(':') + 1).trim();
      return this.formatWith(fmt, now, 'time');
    }
    if (lower.startsWith('datetime:')) {
      const fmt = token.slice(token.indexOf(':') + 1).trim();
      return this.formatWith(fmt, now, 'datetime');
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
        return (globalThis.crypto && 'randomUUID' in globalThis.crypto)
          ? (globalThis.crypto as any).randomUUID()
          : 'uuid_' + Math.random().toString(36).slice(2, 12);
      case 'cursor':
        return null; // removed, marks cursor position
    }

    if (lower.startsWith('config:')) {
      const path = token.slice('config:'.length).trim();
      return this.getConfigPath(context.config, path) ?? '';
    }

    if (lower.startsWith('var:')) {
      const raw = token.slice('var:'.length).trim();
      const [namePart, defaultPart] = this.splitVar(raw);
      const key = namePart.toLowerCase();
      // Priority: persistentVars > prompt cache > default > prompt
      if (this.persistentVars[key] != null) return this.persistentVars[key];
      if (this.varPromptCache.has(key)) return this.varPromptCache.get(key)!;
      let value = defaultPart;
      if (!value) {
        try {
          if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
            value = window.prompt(`Value for ${namePart}:`, '') || '';
          }
        } catch {/* ignore */}
      }
      this.varPromptCache.set(key, value || '');
      return value || '';
    }

    return '{{' + token + '}}'; // leave unknown tokens untouched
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
  private pad(n: number): string { return n < 10 ? '0' + n : '' + n; }

  private formatWith(format: string, d: Date, mode: 'date'|'time'|'datetime'): string {
    if (!format) return mode === 'date' ? this.formatDate(d) : mode === 'time' ? this.formatTime(d) : d.toISOString();
    const hour24 = d.getHours();
    const hour12Raw = hour24 % 12 || 12;
    const map: Record<string,string> = {
      'YYYY': String(d.getFullYear()),
      'MMMM': this.monthName(d.getMonth(), false),
      'MMM': this.monthName(d.getMonth(), true),
      'MM': this.pad(d.getMonth() + 1),
      'M': String(d.getMonth() + 1),
      'DD': this.pad(d.getDate()),
      'D': String(d.getDate()),
      'HH': this.pad(hour24),
      'hh': this.pad(hour12Raw),
      'h': String(hour12Raw),
      'mm': this.pad(d.getMinutes()),
      'ss': this.pad(d.getSeconds()),
      'A': hour24 < 12 ? 'AM' : 'PM',
      'a': hour24 < 12 ? 'am' : 'pm'
    };
    // Order matters: longer tokens first
    return format.replace(/YYYY|MMMM|MMM|MM|M|DD|D|HH|hh|h|mm|ss|A|a/g, t => map[t] || t);
  }

  private monthName(idx: number, short: boolean): string {
    const monthsShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const monthsLong = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return short ? monthsShort[idx] : monthsLong[idx];
  }
}
