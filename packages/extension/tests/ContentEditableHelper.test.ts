import {
  getTextBeforeCaret,
  insertMultilineTextAtRange,
} from '../src/modules/expansion/contentEditableHelper';

describe('contentEditableHelper.insertMultilineTextAtRange', () => {
  const createdNodes: any[] = [];

  beforeEach(() => {
    createdNodes.length = 0;
    (globalThis as any).Node = { ELEMENT_NODE: 1, TEXT_NODE: 3 };
    (globalThis as any).document = {
      createDocumentFragment() {
        const frag: any = {
          nodeType: 11,
          childNodes: [],
          appendChild(child: any) {
            frag.childNodes.push(child);
            return child;
          },
        };
        return frag;
      },
      createTextNode(text: string) {
        const node = { nodeType: 3, data: text, textContent: text };
        createdNodes.push(node);
        return node;
      },
      createElement(tag: string) {
        const el = { nodeType: 1, tagName: tag.toUpperCase() };
        createdNodes.push(el);
        return el;
      },
      createRange() {
        const r: any = {
          startNode: null,
          startOffset: 0,
          collapsed: false,
          setStart(node: any, offset: number) {
            r.startNode = node;
            r.startOffset = offset;
          },
          setStartAfter(node: any) {
            r.startNode = node;
            r.startOffset = -1;
          },
          collapse(flag: boolean) {
            r.collapsed = flag;
          },
        };
        return r;
      },
    };
  });

  test('converts multi-line text into text nodes separated by <br> elements', () => {
    const inserted: any[] = [];
    const range: any = {
      endContainer: {},
      endOffset: 0,
      deleteContents: jest.fn(),
      insertNode(frag: any) {
        inserted.push(...frag.childNodes);
      },
    };
    const selection: any = {
      ranges: [],
      removeAllRanges() {
        selection.ranges = [];
      },
      addRange(r: any) {
        selection.ranges.push(r);
      },
    };

    insertMultilineTextAtRange(selection, range, 'Ali\n2026-12-20\n17:30');

    expect(range.deleteContents).toHaveBeenCalled();
    expect(inserted.map((n) => (n.nodeType === 3 ? n.data : `<${n.tagName}>`))).toEqual([
      'Ali',
      '<BR>',
      '2026-12-20',
      '<BR>',
      '17:30',
    ]);
    expect(selection.ranges).toHaveLength(1);
    expect(selection.ranges[0].startNode.data).toBe('17:30');
    expect(selection.ranges[0].collapsed).toBe(true);
  });

  test('places caret on the right line and offset when cursorIndex spans multiple lines', () => {
    const range: any = {
      endContainer: {},
      endOffset: 0,
      deleteContents: jest.fn(),
      insertNode: jest.fn(),
    };
    const selection: any = {
      ranges: [],
      removeAllRanges() {
        selection.ranges = [];
      },
      addRange(r: any) {
        selection.ranges.push(r);
      },
    };

    // "Hi\nMy name is " -> cursorIndex 5 is on line 2 at offset 2 ("My| name is ")
    insertMultilineTextAtRange(selection, range, 'Hi\nMy name is ', 5);

    expect(selection.ranges).toHaveLength(1);
    expect(selection.ranges[0].startNode.data).toBe('My name is ');
    expect(selection.ranges[0].startOffset).toBe(2);
    expect(selection.ranges[0].collapsed).toBe(true);
  });

  test('getTextBeforeCaret omits synthetic trailing newline on the open caret block', () => {
    const firstBlock = {
      nodeType: 1,
      tagName: 'DIV',
      childNodes: [{ nodeType: 3, textContent: 'First line' }],
    };
    const openCaretBlock = {
      nodeType: 1,
      tagName: 'DIV',
      childNodes: [{ nodeType: 3, textContent: 'hello' }],
    };
    const root: any = { nodeType: 1, tagName: 'DIV' };
    const caretRange: any = {
      endContainer: openCaretBlock.childNodes[0],
      endOffset: 5,
      cloneRange() {
        return {
          selectNodeContents: jest.fn(),
          setEnd: jest.fn(),
          cloneContents() {
            return { childNodes: [firstBlock, openCaretBlock] };
          },
        };
      },
    };

    expect(getTextBeforeCaret(root, caretRange)).toBe('First line\nhello');
  });
});
