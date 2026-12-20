/**
 * Helpers for extracting text and inserting multi-line content cleanly into contentEditable elements.
 */

const BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DIV',
  'DL',
  'DT',
  'DD',
  'FIELDSET',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'FORM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'TR',
  'UL',
]);

/**
 * Extracts text up to the caret inside `root`, preserving line breaks at <br> and block boundaries.
 */
export function getTextBeforeCaret(root: HTMLElement, caretRange: Range): string {
  const preRange = caretRange.cloneRange();
  preRange.selectNodeContents(root);
  preRange.setEnd(caretRange.endContainer, caretRange.endOffset);

  const fragment = preRange.cloneContents();
  let out = '';

  const walk = (node: Node, isTrailingBoundary: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent || '';
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (tag === 'BR') {
      out += '\n';
      return;
    }

    const isBlock = BLOCK_TAGS.has(tag);
    if (isBlock && out.length > 0 && !out.endsWith('\n')) {
      out += '\n';
    }
    for (let i = 0; i < el.childNodes.length; i++) {
      const childIsTrailing = isTrailingBoundary && i === el.childNodes.length - 1;
      walk(el.childNodes[i], childIsTrailing);
    }
    if (isBlock && !isTrailingBoundary && out.length > 0 && !out.endsWith('\n')) {
      out += '\n';
    }
  };

  for (let i = 0; i < fragment.childNodes.length; i++) {
    walk(fragment.childNodes[i], i === fragment.childNodes.length - 1);
  }
  return out;
}

/**
 * Deletes `charCount` characters immediately preceding `caretRange` inside `root`
 * and returns a collapsed Range at the deletion point.
 */
export function deleteCharsBeforeCaret(
  root: HTMLElement,
  caretRange: Range,
  charCount: number
): Range {
  const range = caretRange.cloneRange();
  if (!range.collapsed) {
    range.deleteContents();
  }

  let remaining = charCount;
  if (remaining <= 0) return range;

  // Fast path: caret is inside a text node with enough characters
  if (range.endContainer.nodeType === Node.TEXT_NODE && range.endOffset >= remaining) {
    const textNode = range.endContainer as Text;
    range.setStart(textNode, range.endOffset - remaining);
    range.deleteContents();
    return range;
  }

  // General path: walk backward across text nodes within `root`
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    textNodes.push(cur as Text);
  }

  // Find last text node at or before the caret
  let idx = -1;
  for (let i = textNodes.length - 1; i >= 0; i--) {
    const node = textNodes[i];
    if (node === range.endContainer) {
      idx = i;
      break;
    }
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);
    if (range.compareBoundaryPoints(Range.START_TO_END, nodeRange) >= 0) {
      idx = i;
      break;
    }
  }

  let insertionAnchorRange = range.cloneRange();
  for (let i = idx; i >= 0 && remaining > 0; i--) {
    const node = textNodes[i];
    const endOffset = node === range.endContainer ? range.endOffset : node.data.length;
    if (endOffset <= 0) continue;

    const take = Math.min(remaining, endOffset);
    const delRange = document.createRange();
    delRange.setStart(node, endOffset - take);
    delRange.setEnd(node, endOffset);
    delRange.deleteContents();
    insertionAnchorRange = delRange;
    remaining -= take;
  }

  return insertionAnchorRange;
}

/**
 * Inserts plain text (including multi-line strings with `\n`) into a Range inside a contentEditable
 * element, converting newlines into `<br>` elements so line breaks render reliably across editors.
 */
export function insertMultilineTextAtRange(
  selection: Selection,
  range: Range,
  text: string,
  cursorIndex?: number
): void {
  const normalized = String(text ?? '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  const fragment = document.createDocumentFragment();
  let caretTargetNode: Node | null = null;
  let caretTargetOffset = 0;
  let runningOffset = 0;
  let lastInsertedNode: Node | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineStart = runningOffset;
    const lineEnd = lineStart + line.length;

    const textNode = document.createTextNode(line);
    fragment.appendChild(textNode);
    lastInsertedNode = textNode;

    if (
      typeof cursorIndex === 'number' &&
      caretTargetNode === null &&
      cursorIndex >= lineStart &&
      cursorIndex <= lineEnd
    ) {
      caretTargetNode = textNode;
      caretTargetOffset = cursorIndex - lineStart;
    }

    runningOffset = lineEnd;

    if (i < lines.length - 1) {
      const br = document.createElement('br');
      fragment.appendChild(br);
      lastInsertedNode = br;
      runningOffset += 1; // account for '\n'
    }
  }

  range.deleteContents();
  range.insertNode(fragment);

  const nextRange = document.createRange();
  if (caretTargetNode) {
    nextRange.setStart(caretTargetNode, Math.min(caretTargetOffset, (caretTargetNode as Text).data.length));
    nextRange.collapse(true);
  } else if (lastInsertedNode) {
    nextRange.setStartAfter(lastInsertedNode);
    nextRange.collapse(true);
  } else {
    nextRange.setStart(range.endContainer, range.endOffset);
    nextRange.collapse(true);
  }

  selection.removeAllRanges();
  selection.addRange(nextRange);
}
