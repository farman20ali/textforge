import { PlaceholderContext, PlaceholderResolver } from '../placeholders/PlaceholderResolver';
import {
  getTextBeforeCaret,
} from './contentEditableHelper';
import { detectSiteAdapter, insertTextInContentEditableWithAdapter } from './SiteAdapters';

export type TriggerMode = 'space' | 'tab' | 'enter' | 'ctrlSpace' | 'immediate';

export interface RawSnippet {
  id: string;
  shortcut: string;
  content: string;
  usageCount?: number;
  createdAt?: number;
  updatedAt?: number;
}

export interface PendingSnippetMatch {
  snippet: RawSnippet;
  typedShortcut: string;
  cursorPos?: number;
  caretRange?: Range;
}

interface LastPlainExpansion {
  target: HTMLInputElement | HTMLTextAreaElement;
  previousValue: string;
  previousCaret: number;
  expandedValue: string;
}

/**
 * Propagates typed casing from `typed` to `output` when preserveCase is enabled.
 */
export function applyCasePropagation(typed: string, shortcut: string, output: string): string {
  if (!typed || !output || typed === shortcut) return output;
  const hasLetter = /[a-zA-Z]/.test(typed);
  if (!hasLetter) return output;

  if (typed === typed.toUpperCase() && typed !== typed.toLowerCase()) {
    return output.toUpperCase();
  }
  const first = typed.charAt(0);
  if (
    first === first.toUpperCase() &&
    first !== first.toLowerCase() &&
    typed.slice(1) === typed.slice(1).toLowerCase()
  ) {
    return output.charAt(0).toUpperCase() + output.slice(1);
  }
  return output;
}

export class TextExpansionEngine {
  private snippets: RawSnippet[] = [];
  private enabled = true;
  private placeholderResolver = new PlaceholderResolver();
  private domainAllowed = true;
  private caseSensitive = false;
  private preserveCase = false;
  private triggerMode: TriggerMode = 'space';
  private config: any = undefined;
  private lastPlainExpansion: LastPlainExpansion | null = null;

  setDomainAllowed(value: boolean) {
    this.domainAllowed = value;
  }

  setCaseSensitive(value: boolean) {
    this.caseSensitive = !!value;
  }

  setPreserveCase(value: boolean) {
    this.preserveCase = !!value;
  }

  setTriggerMode(mode: TriggerMode) {
    this.triggerMode = mode || 'space';
  }

  setConfig(config: any) {
    this.config = config;
  }

  setPersistentVariables(vars: { name: string; value: string }[]) {
    this.placeholderResolver.setPersistentVariables(vars);
  }

  load(snippets: RawSnippet[]) {
    this.snippets = snippets || [];
    this.placeholderResolver.setSnippets(this.snippets);
  }

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  canUndo(target: HTMLElement | null): boolean {
    if (!this.lastPlainExpansion || !target) return false;
    const el = target as HTMLInputElement | HTMLTextAreaElement;
    return el === this.lastPlainExpansion.target && el.value === this.lastPlainExpansion.expandedValue;
  }

  undoLastExpansion(target: HTMLElement | null): boolean {
    if (!this.canUndo(target) || !this.lastPlainExpansion) return false;
    const { target: el, previousValue, previousCaret } = this.lastPlainExpansion;
    el.value = previousValue;
    try {
      el.setSelectionRange(previousCaret, previousCaret);
    } catch {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
    this.lastPlainExpansion = null;
    return true;
  }

  private matchesTriggerKey(event: KeyboardEvent): boolean {
    switch (this.triggerMode) {
      case 'immediate':
        return false;
      case 'tab':
        return event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey;
      case 'enter':
        return event.key === 'Enter' && !event.ctrlKey && !event.altKey && !event.metaKey;
      case 'ctrlSpace':
        return event.code === 'Space' && (event.ctrlKey || event.metaKey);
      case 'space':
      default:
        return event.key === ' ' && !event.ctrlKey && !event.altKey && !event.metaKey;
    }
  }

  private findMatch(lastToken: string): RawSnippet | undefined {
    if (!lastToken) return undefined;
    return this.snippets.find((s) => {
      if (this.caseSensitive) return s.shortcut === lastToken;
      return s.shortcut.toLowerCase() === lastToken.toLowerCase();
    });
  }

  private extractTrailingWord(textBeforeCursor: string): string {
    const parts = textBeforeCursor.split(/\s+/);
    return parts.length ? parts[parts.length - 1] : '';
  }

  peekKeyMatch(
    event: KeyboardEvent,
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement
  ): PendingSnippetMatch | null {
    if (!this.enabled || !this.domainAllowed) return null;
    if (event.isComposing || event.keyCode === 229) return null;
    if (!this.matchesTriggerKey(event)) return null;
    return this.findMatchOnTarget(target);
  }

  peekInputMatch(
    event: Event,
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement
  ): PendingSnippetMatch | null {
    if (!this.enabled || !this.domainAllowed) return null;
    if (this.triggerMode !== 'immediate') return null;
    if ((event as InputEvent).isComposing) return null;
    return this.findMatchOnTarget(target);
  }

  private findMatchOnTarget(
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement
  ): PendingSnippetMatch | null {
    if (!target) return null;

    if ((target as HTMLElement).isContentEditable && typeof (target as any).value !== 'string') {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) return null;
      const range = selection.getRangeAt(0);
      let textBeforeCursor = '';
      try {
        textBeforeCursor = getTextBeforeCaret(target as HTMLElement, range);
      } catch {
        return null;
      }
      const lastWord = this.extractTrailingWord(textBeforeCursor);
      const match = this.findMatch(lastWord);
      if (!match) return null;
      return { snippet: match, typedShortcut: lastWord, caretRange: range.cloneRange() };
    }

    if (typeof (target as any).value !== 'string') return null;

    const inputEl = target as HTMLInputElement | HTMLTextAreaElement;
    const cursorPos =
      typeof inputEl.selectionStart === 'number' && inputEl.selectionStart != null
        ? inputEl.selectionStart
        : inputEl.value.length;
    const safePos = Math.min(Math.max(0, cursorPos), inputEl.value.length);

    let textBeforeCursor = '';
    try {
      textBeforeCursor = inputEl.value.substring(0, safePos);
    } catch {
      return null;
    }

    const lastWord = this.extractTrailingWord(textBeforeCursor);
    const match = this.findMatch(lastWord);
    if (!match) return null;
    return { snippet: match, typedShortcut: lastWord, cursorPos: safePos };
  }

  expandMatch(
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement,
    pending: PendingSnippetMatch,
    extraContext: Partial<PlaceholderContext> = {}
  ): boolean {
    if (!target || !pending) return false;
    if ((target as HTMLElement).isContentEditable && typeof (target as any).value !== 'string') {
      const selection = document.getSelection();
      const range =
        pending.caretRange ||
        (selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null);
      if (!range) return false;
      this.expandContentEditable(
        target as HTMLElement,
        range,
        pending.typedShortcut,
        pending.snippet,
        extraContext
      );
      return true;
    }
    if (typeof (target as any).value !== 'string') return false;
    const inputEl = target as HTMLInputElement | HTMLTextAreaElement;
    const pos =
      typeof pending.cursorPos === 'number'
        ? pending.cursorPos
        : inputEl.selectionStart ?? inputEl.value.length;
    this.expandPlainInput(inputEl, pos, pending.typedShortcut, pending.snippet, extraContext);
    return true;
  }

  processKeyEvent(
    event: KeyboardEvent,
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement
  ): RawSnippet | null {
    if (!this.enabled || !this.domainAllowed) return null;
    if (event.isComposing || event.keyCode === 229) return null;
    if (!this.matchesTriggerKey(event)) return null;

    return this.tryExpand(target, event);
  }

  processInputEvent(
    event: Event,
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement
  ): RawSnippet | null {
    if (!this.enabled || !this.domainAllowed) return null;
    if (this.triggerMode !== 'immediate') return null;
    if ((event as InputEvent).isComposing) return null;

    return this.tryExpand(target);
  }

  private tryExpand(
    target: HTMLInputElement | HTMLTextAreaElement | HTMLElement,
    keyEvent?: KeyboardEvent
  ): RawSnippet | null {
    if (!target) return null;

    if ((target as HTMLElement).isContentEditable && typeof (target as any).value !== 'string') {
      return this.processContentEditable(keyEvent, target as HTMLElement);
    }

    if (typeof (target as any).value !== 'string') return null;

    const inputEl = target as HTMLInputElement | HTMLTextAreaElement;
    const cursorPos =
      typeof inputEl.selectionStart === 'number' && inputEl.selectionStart != null
        ? inputEl.selectionStart
        : inputEl.value.length;
    const safePos = Math.min(Math.max(0, cursorPos), inputEl.value.length);

    let textBeforeCursor = '';
    try {
      textBeforeCursor = inputEl.value.substring(0, safePos);
    } catch {
      return null;
    }

    const lastWord = this.extractTrailingWord(textBeforeCursor);
    const match = this.findMatch(lastWord);
    if (!match) return null;

    keyEvent?.preventDefault();
    this.expandPlainInput(inputEl, safePos, lastWord, match);
    return match;
  }

  private expandPlainInput(
    target: HTMLInputElement | HTMLTextAreaElement,
    cursorPos: number,
    typedShortcut: string,
    snippet: RawSnippet,
    extraContext: Partial<PlaceholderContext> = {}
  ) {
    const previousValue = target.value;
    const safeCursor = Math.min(Math.max(0, cursorPos), target.value.length);
    const startIdx = Math.max(0, safeCursor - typedShortcut.length);
    const beforeShortcut = target.value.slice(0, startIdx);
    const afterCursor = target.value.slice(safeCursor);
    const resolved = this.placeholderResolver.resolve(snippet.content, {
      config: this.config,
      snippets: this.snippets,
      ...extraContext,
    });
    const finalText =
      this.preserveCase && !this.caseSensitive
        ? applyCasePropagation(typedShortcut, snippet.shortcut, resolved.text)
        : resolved.text;

    target.value = beforeShortcut + finalText + afterCursor;
    this.lastPlainExpansion = {
      target,
      previousValue,
      previousCaret: safeCursor,
      expandedValue: target.value,
    };

    try {
      let newCursor = beforeShortcut.length + finalText.length;
      if (typeof resolved.cursorIndex === 'number') {
        newCursor = beforeShortcut.length + resolved.cursorIndex;
      }
      target.setSelectionRange(newCursor, newCursor);
    } catch {
      // ignore selection errors on unsupported input types
    }
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private processContentEditable(
    keyEvent: KeyboardEvent | undefined,
    el: HTMLElement
  ): RawSnippet | null {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    let textBeforeCursor = '';
    try {
      textBeforeCursor = getTextBeforeCaret(el, range);
    } catch {
      return null;
    }

    const lastWord = this.extractTrailingWord(textBeforeCursor);
    const match = this.findMatch(lastWord);
    if (!match) return null;

    keyEvent?.preventDefault();
    this.expandContentEditable(el, range, lastWord, match);
    return match;
  }

  private expandContentEditable(
    root: HTMLElement,
    caretRange: Range,
    typedShortcut: string,
    snippet: RawSnippet,
    extraContext: Partial<PlaceholderContext> = {}
  ) {
    try {
      const resolved = this.placeholderResolver.resolve(snippet.content, {
        config: this.config,
        snippets: this.snippets,
        ...extraContext,
      });
      const finalText =
        this.preserveCase && !this.caseSensitive
          ? applyCasePropagation(typedShortcut, snippet.shortcut, resolved.text)
          : resolved.text;
      const hostname = typeof location !== 'undefined' ? location.hostname : '';
      const adapter = detectSiteAdapter(hostname, root);
      insertTextInContentEditableWithAdapter(
        root,
        caretRange,
        typedShortcut.length,
        finalText,
        adapter,
        resolved.cursorIndex
      );
    } catch {
      // swallow errors to avoid breaking host page
    }
  }
}
