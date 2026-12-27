import {
  detectSiteAdapter,
  insertTextInContentEditableWithAdapter,
  TOP_SITE_ADAPTERS,
} from '../src/modules/expansion/SiteAdapters';

describe('Top-10 Site Adapters (Compatibility Matrix)', () => {
  test('registers all 10 compatibility targets', () => {
    expect(TOP_SITE_ADAPTERS).toHaveLength(10);
    const ids = TOP_SITE_ADAPTERS.map((a) => a.id);
    expect(ids).toEqual([
      'plain',
      'gmail',
      'outlook',
      'slack',
      'linkedin',
      'whatsapp',
      'notion',
      'jira',
      'github',
      'helpdesk',
    ]);
  });

  test.each([
    ['mail.google.com', 'gmail'],
    ['outlook.office.com', 'outlook'],
    ['app.slack.com', 'slack'],
    ['www.linkedin.com', 'linkedin'],
    ['web.whatsapp.com', 'whatsapp'],
    ['www.notion.so', 'notion'],
    ['acme.atlassian.net', 'jira'],
    ['acme.zendesk.com', 'helpdesk'],
    ['app.intercom.com', 'helpdesk'],
  ])('selects %s -> %s adapter', (hostname, expectedId) => {
    const adapter = detectSiteAdapter(hostname, { tagName: 'DIV' } as unknown as HTMLElement);
    expect(adapter.id).toBe(expectedId);
  });

  test('detects github textarea and framework attributes as fallback', () => {
    expect(
      detectSiteAdapter('github.com', { tagName: 'TEXTAREA' } as unknown as HTMLElement).id
    ).toBe('github');

    const lexicalEl = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'data-lexical-editor' ? 'true' : null),
    } as unknown as HTMLElement;
    expect(detectSiteAdapter('custom.chat.local', lexicalEl).id).toBe('whatsapp');
  });

  test('prefers execCommand insertText for framework-backed editors and falls back cleanly', () => {
    const execCommand = jest.fn(() => true);
    const selection = {
      rangeCount: 1,
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
      getRangeAt: () => range,
    };
    const textNode = {
      nodeType: 3,
      data: 'sig',
      textContent: 'sig',
    };
    const range: any = {
      collapsed: true,
      endContainer: textNode,
      endOffset: 3,
      cloneRange: () => ({ ...range }),
      setStart: jest.fn(),
      collapse: jest.fn(),
      deleteContents: jest.fn(),
    };
    (globalThis as any).Node = { ELEMENT_NODE: 1, TEXT_NODE: 3 };
    (globalThis as any).document = {
      getSelection: () => selection,
      execCommand,
    };

    const whatsappAdapter = detectSiteAdapter('web.whatsapp.com', {
      tagName: 'DIV',
    } as unknown as HTMLElement);
    const ok = insertTextInContentEditableWithAdapter(
      { dispatchEvent: jest.fn() } as unknown as HTMLElement,
      range,
      3,
      'Hello!',
      whatsappAdapter
    );

    expect(ok).toBe(true);
    expect(execCommand).toHaveBeenCalledWith('insertText', false, 'Hello!');
  });
});
