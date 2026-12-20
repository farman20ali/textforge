import { PlaceholderResolver } from '../placeholders/PlaceholderResolver';

export type TriggerMode = 'space' | 'tab' | 'enter' | 'ctrlSpace' | 'immediate';

export interface RawSnippet {
  id: string;
  shortcut: string;
  content: string;
  usageCount?: number;
  createdAt?: number;
  updatedAt?: number;
}

export class TextExpansionEngine {
  private snippets: RawSnippet[] = [];
  private enabled = true;
  private placeholderResolver = new PlaceholderResolver();
  private domainAllowed = true;
  private caseSensitive = false;
  private triggerMode: TriggerMode = 'space';

  setDomainAllowed(value: boolean) {
    this.domainAllowed = value;
  }

  setCaseSensitive(value: boolean) {
    this.caseSensitive = !!value;
  }

  setTriggerMode(mode: TriggerMode) {
    this.triggerMode = mode || 'space';
  }

  setPersistentVariables(vars: { name: string; value: string }[]) {
    this.placeholderResolver.setPersistentVariables(vars);
  }

  load(snippets: RawSnippet[]) {
    this.snippets = snippets || [];
  }

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  private matchesTriggerKey(event: KeyboardEvent): boolean {
    switch (this.triggerMode) {
      case 'immediate':
        return false; // handled via processInputEvent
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

  private findMatch(lastWord: string): RawSnippet | undefined {
    if (!lastWord) return undefined;
    return this.snippets.find((s) => {
      if (this.caseSensitive) return s.shortcut === lastWord;
      return s.shortcut.toLowerCase() === lastWord.toLowerCase();
    });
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

    const parts = textBeforeCursor.split(/\s+/);
    const lastWord = parts.length ? parts[parts.length - 1] : '';
    const match = this.findMatch(lastWord);
    if (!match) return null;

    keyEvent?.preventDefault();
    this.expandPlainInput(inputEl, safePos, lastWord.length, match);
    return match;
  }

  private expandPlainInput(
    target: HTMLInputElement | HTMLTextAreaElement,
    cursorPos: number,
    shortcutLength: number,
    snippet: RawSnippet
  ) {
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
    const match = this.findMatch(lastWord);
    if (!match) return null;

    keyEvent?.preventDefault();
    this.expandContentEditable(el, range, lastWord, match);
    return match;
  }

  private expandContentEditable(
    root: HTMLElement,
    caretRange: Range,
    shortcut: string,
    snippet: RawSnippet
  ) {
    try {
      const selection = document.getSelection();
      if (!selection) return;
      const range = caretRange.cloneRange();
      if (range.endContainer.nodeType !== Node.TEXT_NODE) {
        const txt = document.createTextNode('');
        range.insertNode(txt);
        range.setStart(txt, 0);
        range.setEnd(txt, 0);
      }
      const endNode = range.endContainer as Text;
      const endOffset = range.endOffset;
      const existingText = endNode.data;
      const startOffset = Math.max(0, endOffset - shortcut.length);
      const segment = existingText.slice(startOffset, endOffset);
      if (segment.toLowerCase() !== shortcut.toLowerCase()) {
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
      if (typeof resolved.cursorIndex === 'number') {
        range.setStart(node, Math.min(resolved.cursorIndex, node.data.length));
        range.collapse(true);
      } else {
        range.collapse(false);
      }
      selection.removeAllRanges();
      selection.addRange(range);
      root.dispatchEvent(new InputEvent('input', { bubbles: true }));
    } catch {
      // swallow errors to avoid breaking host page
    }
  }
}
