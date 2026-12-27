/**
 * CSP-safe template logic and expression evaluator (zero eval / zero Function).
 * Supports:
 *  - {{if: expr}} ... {{elseif: expr}} ... {{else}} ... {{endif}}
 *  - {{repeat: countExpr}} ... {{endrepeat}} (and {{repeat: countExpr as varName}})
 *  - {{calc: expr}} and {{= expr}}
 */

export type EvalValue = string | number | boolean;
export type EvalScope = Record<string, EvalValue>;

const MAX_REPEAT_ITERATIONS = 200;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

type TokenType =
  | 'number'
  | 'string'
  | 'boolean'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

function tokenizeExpression(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Two-character operators
    const two = input.slice(i, i + 2);
    if (two === '==' || two === '!=' || two === '<=' || two === '>=' || two === '&&' || two === '||') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i++;
      continue;
    }

    if ('+-*/%<>!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // String literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let out = '';
      while (i < len && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < len) {
          const next = input[i + 1];
          if (next === 'n') out += '\n';
          else if (next === 't') out += '\t';
          else out += next;
          i += 2;
        } else {
          out += input[i];
          i++;
        }
      }
      if (i < len && input[i] === quote) i++;
      tokens.push({ type: 'string', value: out });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < len && /[0-9]/.test(input[i + 1]))) {
      let numStr = '';
      let seenDot = false;
      while (i < len && (/[0-9]/.test(input[i]) || (!seenDot && input[i] === '.'))) {
        if (input[i] === '.') seenDot = true;
        numStr += input[i];
        i++;
      }
      tokens.push({ type: 'number', value: numStr });
      continue;
    }

    // Identifier / keyword
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < len && /[a-zA-Z0-9_.]/.test(input[i])) {
        ident += input[i];
        i++;
      }
      const lower = ident.toLowerCase();
      if (lower === 'true' || lower === 'false') {
        tokens.push({ type: 'boolean', value: lower });
      } else if (lower === 'and') {
        tokens.push({ type: 'op', value: '&&' });
      } else if (lower === 'or') {
        tokens.push({ type: 'op', value: '||' });
      } else if (lower === 'not') {
        tokens.push({ type: 'op', value: '!' });
      } else {
        tokens.push({ type: 'ident', value: ident });
      }
      continue;
    }

    throw new Error(`Unexpected character in expression: "${ch}"`);
  }

  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

export function isTruthy(val: EvalValue): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) && val !== 0;
  const trimmed = String(val ?? '').trim().toLowerCase();
  return trimmed !== '' && trimmed !== 'false' && trimmed !== '0';
}

function toNumber(val: EvalValue): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'boolean') return val ? 1 : 0;
  const n = Number(String(val).trim());
  return Number.isFinite(n) ? n : 0;
}

function formatNumber(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (Number.isInteger(n)) return n;
  return Number(n.toPrecision(12));
}

function callBuiltin(name: string, args: EvalValue[]): EvalValue {
  switch (name.toLowerCase()) {
    case 'round': {
      const val = toNumber(args[0] ?? 0);
      const decimals = Math.max(0, Math.min(10, Math.trunc(toNumber(args[1] ?? 0))));
      const factor = Math.pow(10, decimals);
      return Math.round((val + Number.EPSILON) * factor) / factor;
    }
    case 'floor':
      return Math.floor(toNumber(args[0] ?? 0));
    case 'ceil':
      return Math.ceil(toNumber(args[0] ?? 0));
    case 'abs':
      return Math.abs(toNumber(args[0] ?? 0));
    case 'min':
      return args.length ? Math.min(...args.map(toNumber)) : 0;
    case 'max':
      return args.length ? Math.max(...args.map(toNumber)) : 0;
    case 'len':
      return String(args[0] ?? '').length;
    case 'upper':
      return String(args[0] ?? '').toUpperCase();
    case 'lower':
      return String(args[0] ?? '').toLowerCase();
    case 'trim':
      return String(args[0] ?? '').trim();
    case 'contains':
      return String(args[0] ?? '').toLowerCase().includes(String(args[1] ?? '').toLowerCase());
    case 'startswith':
      return String(args[0] ?? '').startsWith(String(args[1] ?? ''));
    case 'endswith':
      return String(args[0] ?? '').endsWith(String(args[1] ?? ''));
    case 'replace':
      return String(args[0] ?? '').split(String(args[1] ?? '')).join(String(args[2] ?? ''));
    case 'number':
      return toNumber(args[0] ?? 0);
    case 'text':
      return String(args[0] ?? '');
    default:
      throw new Error(`Unknown function: ${name}`);
  }
}

function resolveIdentifier(ident: string, scope: EvalScope): EvalValue {
  if (!ident) return '';
  const parts = ident.split('.');
  if (parts.some((p) => BLOCKED_KEYS.has(p))) return '';

  if (Object.prototype.hasOwnProperty.call(scope, ident)) {
    return scope[ident];
  }
  const lower = ident.toLowerCase();
  for (const key of Object.keys(scope)) {
    if (!BLOCKED_KEYS.has(key) && key.toLowerCase() === lower) {
      return scope[key];
    }
  }
  return '';
}

class ExpressionParser {
  private pos = 0;

  constructor(private tokens: Token[], private scope: EvalScope) {}

  private peek(): Token {
    return this.tokens[this.pos] || { type: 'eof', value: '' };
  }

  private consume(): Token {
    const tok = this.peek();
    this.pos++;
    return tok;
  }

  parse(): EvalValue {
    const result = this.parseOr();
    if (this.peek().type !== 'eof') {
      throw new Error(`Unexpected token "${this.peek().value}"`);
    }
    return result;
  }

  private parseOr(): EvalValue {
    let left = this.parseAnd();
    while (this.peek().type === 'op' && this.peek().value === '||') {
      this.consume();
      const right = this.parseAnd();
      left = isTruthy(left) || isTruthy(right);
    }
    return left;
  }

  private parseAnd(): EvalValue {
    let left = this.parseEquality();
    while (this.peek().type === 'op' && this.peek().value === '&&') {
      this.consume();
      const right = this.parseEquality();
      left = isTruthy(left) && isTruthy(right);
    }
    return left;
  }

  private parseEquality(): EvalValue {
    let left = this.parseComparison();
    while (this.peek().type === 'op' && (this.peek().value === '==' || this.peek().value === '!=')) {
      const op = this.consume().value;
      const right = this.parseComparison();
      const equal =
        typeof left === 'number' && typeof right === 'number'
          ? left === right
          : String(left).trim() === String(right).trim();
      left = op === '==' ? equal : !equal;
    }
    return left;
  }

  private parseComparison(): EvalValue {
    let left = this.parseAdditive();
    while (
      this.peek().type === 'op' &&
      ['<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      const right = this.parseAdditive();
      const lNum = Number(left);
      const rNum = Number(right);
      const numericBoth =
        left !== '' &&
        right !== '' &&
        typeof left !== 'boolean' &&
        typeof right !== 'boolean' &&
        Number.isFinite(lNum) &&
        Number.isFinite(rNum);
      if (numericBoth) {
        if (op === '<') left = lNum < rNum;
        else if (op === '<=') left = lNum <= rNum;
        else if (op === '>') left = lNum > rNum;
        else left = lNum >= rNum;
      } else {
        const ls = String(left);
        const rs = String(right);
        if (op === '<') left = ls < rs;
        else if (op === '<=') left = ls <= rs;
        else if (op === '>') left = ls > rs;
        else left = ls >= rs;
      }
    }
    return left;
  }

  private parseAdditive(): EvalValue {
    let left = this.parseMultiplicative();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseMultiplicative();
      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          const lAsNum = Number(left);
          const rAsNum = Number(right);
          const bothNumericStrings =
            String(left).trim() !== '' &&
            String(right).trim() !== '' &&
            Number.isFinite(lAsNum) &&
            Number.isFinite(rAsNum);
          left = bothNumericStrings ? formatNumber(lAsNum + rAsNum) : String(left) + String(right);
        } else {
          left = formatNumber(toNumber(left) + toNumber(right));
        }
      } else {
        left = formatNumber(toNumber(left) - toNumber(right));
      }
    }
    return left;
  }

  private parseMultiplicative(): EvalValue {
    let left = this.parseUnary();
    while (
      this.peek().type === 'op' &&
      (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === '%')
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      const a = toNumber(left);
      const b = toNumber(right);
      if (op === '*') left = formatNumber(a * b);
      else if (op === '/') left = b === 0 ? 0 : formatNumber(a / b);
      else left = b === 0 ? 0 : formatNumber(a % b);
    }
    return left;
  }

  private parseUnary(): EvalValue {
    if (this.peek().type === 'op' && ['!', '-', '+'].includes(this.peek().value)) {
      const op = this.consume().value;
      const val = this.parseUnary();
      if (op === '!') return !isTruthy(val);
      if (op === '-') return formatNumber(-toNumber(val));
      return formatNumber(toNumber(val));
    }
    return this.parsePrimary();
  }

  private parsePrimary(): EvalValue {
    const tok = this.peek();
    if (tok.type === 'number') {
      this.consume();
      return Number(tok.value);
    }
    if (tok.type === 'string') {
      this.consume();
      return tok.value;
    }
    if (tok.type === 'boolean') {
      this.consume();
      return tok.value === 'true';
    }
    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseOr();
      if (this.peek().type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return inner;
    }
    if (tok.type === 'ident') {
      this.consume();
      if (this.peek().type === 'lparen') {
        this.consume();
        const args: EvalValue[] = [];
        if (this.peek().type !== 'rparen') {
          args.push(this.parseOr());
          while (this.peek().type === 'comma') {
            this.consume();
            args.push(this.parseOr());
          }
        }
        if (this.peek().type !== 'rparen') {
          throw new Error('Missing closing parenthesis in function call');
        }
        this.consume();
        return callBuiltin(tok.value, args);
      }
      return resolveIdentifier(tok.value, this.scope);
    }
    throw new Error(`Unexpected token "${tok.value || 'EOF'}"`);
  }
}

export function evaluateExpression(expr: string, scope: EvalScope = {}): EvalValue {
  const trimmed = String(expr || '').trim();
  if (!trimmed) return '';
  const tokens = tokenizeExpression(trimmed);
  return new ExpressionParser(tokens, scope).parse();
}

interface TagMatch {
  start: number;
  end: number;
  inner: string;
}

function findAllMustacheTags(text: string): TagMatch[] {
  const tags: TagMatch[] = [];
  const pattern = /{{\s*([^{}]+?)\s*}}/g;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    tags.push({
      start: m.index,
      end: m.index + m[0].length,
      inner: m[1].trim(),
    });
  }
  return tags;
}

function classifyControlTag(inner: string):
  | { kind: 'if'; expr: string }
  | { kind: 'elseif'; expr: string }
  | { kind: 'else' }
  | { kind: 'endif' }
  | { kind: 'repeat'; spec: string }
  | { kind: 'endrepeat' }
  | null {
  const lower = inner.toLowerCase();
  if (lower.startsWith('if:')) return { kind: 'if', expr: inner.slice(3).trim() };
  if (lower.startsWith('elseif:')) return { kind: 'elseif', expr: inner.slice(7).trim() };
  if (lower.startsWith('elif:')) return { kind: 'elseif', expr: inner.slice(5).trim() };
  if (lower === 'else') return { kind: 'else' };
  if (lower === 'endif') return { kind: 'endif' };
  if (lower.startsWith('repeat:')) return { kind: 'repeat', spec: inner.slice(7).trim() };
  if (lower === 'endrepeat') return { kind: 'endrepeat' };
  return null;
}

function findMatchingEnd(
  tags: TagMatch[],
  openIdx: number,
  openKind: 'if' | 'repeat'
): { closeIdx: number; branches: number[]; elseIdx: number } {
  let depth = 0;
  const branches: number[] = [];
  let elseIdx = -1;

  for (let i = openIdx + 1; i < tags.length; i++) {
    const ctrl = classifyControlTag(tags[i].inner);
    if (!ctrl) continue;

    if (openKind === 'if') {
      if (ctrl.kind === 'if') {
        depth++;
      } else if (ctrl.kind === 'endif') {
        if (depth === 0) return { closeIdx: i, branches, elseIdx };
        depth--;
      } else if (depth === 0 && ctrl.kind === 'elseif' && elseIdx === -1) {
        branches.push(i);
      } else if (depth === 0 && ctrl.kind === 'else' && elseIdx === -1) {
        elseIdx = i;
      }
    } else {
      if (ctrl.kind === 'repeat') {
        depth++;
      } else if (ctrl.kind === 'endrepeat') {
        if (depth === 0) return { closeIdx: i, branches: [], elseIdx: -1 };
        depth--;
      }
    }
  }

  return { closeIdx: -1, branches, elseIdx };
}

function evaluateBlocks(text: string, scope: EvalScope, depth = 0): string {
  if (depth > 20 || !text) return text;
  const tags = findAllMustacheTags(text);

  for (let i = 0; i < tags.length; i++) {
    const ctrl = classifyControlTag(tags[i].inner);
    if (!ctrl) continue;

    if (ctrl.kind === 'if') {
      const { closeIdx, branches, elseIdx } = findMatchingEnd(tags, i, 'if');
      if (closeIdx === -1) continue;

      const before = text.slice(0, tags[i].start);
      const after = text.slice(tags[closeIdx].end);

      // Build ordered [conditionExpr | null, bodyStart, bodyEnd]
      const condStarts = [i, ...branches];
      let chosenBody = '';
      let matched = false;

      for (let b = 0; b < condStarts.length; b++) {
        const condTagIdx = condStarts[b];
        const condCtrl = classifyControlTag(tags[condTagIdx].inner) as { expr: string };
        const nextBoundaryTagIdx =
          b + 1 < condStarts.length
            ? condStarts[b + 1]
            : elseIdx !== -1
              ? elseIdx
              : closeIdx;

        let condPass = false;
        try {
          condPass = isTruthy(evaluateExpression(condCtrl.expr, scope));
        } catch {
          condPass = false;
        }
        if (condPass) {
          chosenBody = text.slice(tags[condTagIdx].end, tags[nextBoundaryTagIdx].start);
          matched = true;
          break;
        }
      }

      if (!matched && elseIdx !== -1) {
        chosenBody = text.slice(tags[elseIdx].end, tags[closeIdx].start);
      }

      const evaluatedBody = evaluateBlocks(chosenBody, scope, depth + 1);
      return evaluateBlocks(before + evaluatedBody + after, scope, depth + 1);
    }

    if (ctrl.kind === 'repeat') {
      const { closeIdx } = findMatchingEnd(tags, i, 'repeat');
      if (closeIdx === -1) continue;

      const before = text.slice(0, tags[i].start);
      const body = text.slice(tags[i].end, tags[closeIdx].start);
      const after = text.slice(tags[closeIdx].end);

      const asMatch = /^(.*?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i.exec(ctrl.spec);
      const countExpr = asMatch ? asMatch[1].trim() : ctrl.spec;
      const loopVar = asMatch ? asMatch[2].trim() : null;

      let count = 0;
      try {
        count = Math.trunc(toNumber(evaluateExpression(countExpr, scope)));
      } catch {
        count = 0;
      }
      count = Math.max(0, Math.min(MAX_REPEAT_ITERATIONS, count));

      let repeated = '';
      for (let idx = 0; idx < count; idx++) {
        const iterScope: EvalScope = {
          ...scope,
          index: idx,
          index1: idx + 1,
          ...(loopVar ? { [loopVar]: idx + 1 } : {}),
        };
        const iterBody = body
          .replace(/{{\s*index\s*}}/gi, String(idx))
          .replace(/{{\s*index1\s*}}/gi, String(idx + 1))
          .replace(
            loopVar ? new RegExp(`{{\\s*${loopVar}\\s*}}`, 'gi') : /$^/,
            String(idx + 1)
          );
        repeated += evaluateBlocks(iterBody, iterScope, depth + 1);
      }

      return evaluateBlocks(before + repeated + after, scope, depth + 1);
    }
  }

  return text;
}

export function evaluateTemplateLogic(text: string, scope: EvalScope = {}): string {
  if (!text || typeof text !== 'string') return text;
  const afterBlocks = evaluateBlocks(text, scope);

  // Replace {{calc: ...}} and {{= ...}}
  return afterBlocks.replace(/{{\s*(calc:|=(?!=))\s*([^{}]+?)\s*}}/gi, (full, _op, expr) => {
    try {
      const val = evaluateExpression(expr, scope);
      return String(val);
    } catch {
      return full;
    }
  });
}
