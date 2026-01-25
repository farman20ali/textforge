// (Optional utilities could be imported from shared later; removed unresolved import)

export interface RawSnippet {
  id: string;
  shortcut: string;
  content: string;
  usageCount?: number;
  createdAt?: number;
  updatedAt?: number;
}

import { PlaceholderResolver } from '../placeholders/PlaceholderResolver';

export class TextExpansionEngine {
  private snippets: RawSnippet[] = [];
  private enabled = true;
  private debug = false;
  private placeholderResolver = new PlaceholderResolver();
  private variablesLoaded = false;
  private domainAllowed = true;
  private caseSensitive = false;

  setDomainAllowed(value: boolean) { this.domainAllowed = value; }
  setCaseSensitive(value: boolean) { this.caseSensitive = !!value; }
  setPersistentVariables(vars: { name:string; value:string }[]) {
    this.placeholderResolver.setPersistentVariables(vars);
    this.variablesLoaded = true;
  }

  load(snippets: RawSnippet[]) {
    this.snippets = snippets || [];
  }

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  processKeyEvent(event: KeyboardEvent, target: HTMLInputElement | HTMLTextAreaElement | HTMLElement): RawSnippet | null {
  if (!this.enabled || !this.domainAllowed) return null;
    // Allow content script to gate by triggerMode; still guard common triggers for performance.
    if (![' ', 'Tab', 'Enter'].includes(event.key) && !(event.code === 'Space' && (event.ctrlKey || event.metaKey))) {
      return null;
    }
    // contentEditable support
    if ((target as HTMLElement).isContentEditable && typeof (target as any).value !== 'string') {
      return this.processContentEditable(event, target as HTMLElement);
    }
    if (!target || typeof (target as any).value !== 'string') return null;

    const inputEl = target as HTMLInputElement | HTMLTextAreaElement;
    if (typeof inputEl.value !== 'string') return null; // extra guard
    const cursorPos = typeof inputEl.selectionStart === 'number' && inputEl.selectionStart != null
      ? inputEl.selectionStart
      : inputEl.value.length;
    // Defensive: clamp cursorPos
    const safePos = Math.min(Math.max(0, cursorPos), inputEl.value.length);
    let textBeforeCursor = '';
    try {
      textBeforeCursor = inputEl.value.substring(0, safePos);
    } catch {
      return null; // Avoid throwing inside content script
    }
    const parts = textBeforeCursor.split(/\s+/);
    const lastWord = parts.length ? parts[parts.length - 1] : '';
    if (!lastWord) return null;

    const match = this.snippets.find(s => {
      if (this.caseSensitive) return s.shortcut === lastWord;
      return s.shortcut.toLowerCase() === lastWord.toLowerCase();
    });
    if (!match) return null;

    event.preventDefault();
    this.expandPlainInput(inputEl, cursorPos, lastWord.length, match);
    return match;
  }

  private expandPlainInput(target: HTMLInputElement | HTMLTextAreaElement, cursorPos: number, shortcutLength: number, snippet: RawSnippet) {
    const safeCursor = Math.min(Math.max(0, cursorPos), target.value.length);
    const startIdx = Math.max(0, safeCursor - shortcutLength);
    const beforeShortcut = target.value.slice(0, startIdx);
    const afterCursor = target.value.slice(safeCursor);
    const resolved = this.placeholderResolver.resolve(snippet.content, {});
    const finalText = resolved.text;
    target.value = beforeShortcut + finalText + afterCursor;
    try {
      let newCursor = beforeShortcut.length + finalText.length;
      if (typeof resolved.cursorIndex === 'number') {
        newCursor = beforeShortcut.length + resolved.cursorIndex;
      }
      target.setSelectionRange(newCursor, newCursor);
    } catch {/* ignore selection errors */}
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // --- contentEditable support ---
  private processContentEditable(event: KeyboardEvent, el: HTMLElement): RawSnippet | null {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    // Build text up to caret within the element (simplistic approach)
    const preCaretRange = range.cloneRange();
    preCaretRange.selectNodeContents(el);
    preCaretRange.setEnd(range.endContainer, range.endOffset);
    let textBeforeCursor = '';
    try {
      textBeforeCursor = preCaretRange.toString();
    } catch {
      return null;
    }
    const parts = textBeforeCursor.split(/\s+/);
    const lastWord = parts.length ? parts[parts.length - 1] : '';
    if (!lastWord) return null;
    const match = this.snippets.find(s => {
      if (this.caseSensitive) return s.shortcut === lastWord;
      return s.shortcut.toLowerCase() === lastWord.toLowerCase();
    });
    if (!match) return null;
    event.preventDefault();
    this.expandContentEditable(el, range, lastWord, match);
    return match;
  }

  private expandContentEditable(root: HTMLElement, caretRange: Range, shortcut: string, snippet: RawSnippet) {
    try {
      // Replace the shortcut preceding the caret
      const selection = document.getSelection();
      if (!selection) return;
      // Move range start back by shortcut length
      const range = caretRange.cloneRange();
      // Defensive: ensure endContainer is a text node; if not, create one
      if (range.endContainer.nodeType !== Node.TEXT_NODE) {
        // Insert a text node at caret for consistent manipulation
        const txt = document.createTextNode('');
        range.insertNode(txt);
        range.setStart(txt, 0);
        range.setEnd(txt, 0);
      }
      const endNode = range.endContainer as Text;
      const endOffset = range.endOffset;
      const existingText = endNode.data;
      const startOffset = Math.max(0, endOffset - shortcut.length);
      // Verify the segment actually matches the shortcut (case-insensitive)
      const segment = existingText.slice(startOffset, endOffset);
      if (segment.toLowerCase() !== shortcut.toLowerCase()) {
        // Fallback: scan backward for whitespace
        const wsIndex = existingText.lastIndexOf(' ', endOffset - 1);
        const fallbackStart = wsIndex === -1 ? 0 : wsIndex + 1;
        range.setStart(endNode, fallbackStart);
      } else {
        range.setStart(endNode, startOffset);
      }
      range.deleteContents();
      const resolved = this.placeholderResolver.resolve(snippet.content, {});
      const node = document.createTextNode(resolved.text);
      range.insertNode(node);
      // Collapse after inserted content
      if (typeof resolved.cursorIndex === 'number') {
        range.setStart(node, Math.min(resolved.cursorIndex, node.data.length));
        range.collapse(true);
      } else {
        range.collapse(false);
      }
      selection.removeAllRanges();
      selection.addRange(range);
      // Dispatch synthetic input event for frameworks listening
      root.dispatchEvent(new InputEvent('input', { bubbles: true }));
    } catch {/* swallow errors to avoid breaking host page */}
  }
}
