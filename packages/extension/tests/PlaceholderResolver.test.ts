import {
  hasClipboardPlaceholder,
  isValidPlaceholderToken,
  PlaceholderResolver,
} from '../src/modules/placeholders/PlaceholderResolver';

describe('PlaceholderResolver', () => {
  const fixedNow = new Date(2026, 11, 20, 14, 5, 9); // 2026-12-20 14:05:09 local

  test('resolves date, time, and custom formats', () => {
    const resolver = new PlaceholderResolver();
    const res = resolver.resolve(
      '{{date}} | {{date:DD/MM/YYYY}} | {{time}} | {{time:HH:mm:ss}}',
      { now: fixedNow }
    );
    expect(res.text).toBe('2026-12-20 | 20/12/2026 | 14:05 | 14:05:09');
  });

  test('resolves relative date offsets with optional format', () => {
    const resolver = new PlaceholderResolver();
    const res = resolver.resolve('{{date:+7d}} | {{date:-2w:DD/MM/YYYY}} | {{date:+1y}}', {
      now: fixedNow,
    });
    expect(res.text).toBe('2026-12-27 | 06/12/2026 | 2027-12-20');
  });

  test('resolves text transforms, random, and page context', () => {
    const resolver = new PlaceholderResolver();
    const res = resolver.resolve(
      '{{uppercase:hello}} {{lowercase:WORLD}} {{capitalize:textForge}} | {{page:title}} ({{page:url}})',
      { page: { title: 'Inbox', url: 'https://mail.google.com/' } }
    );
    expect(res.text).toBe('HELLO world Textforge | Inbox (https://mail.google.com/)');

    const rnd = resolver.resolve('{{random:alpha,beta}}');
    expect(['alpha', 'beta']).toContain(rnd.text);
  });

  test('resolves nested snippets and guards against infinite cycles', () => {
    const resolver = new PlaceholderResolver();
    resolver.setSnippets([
      { shortcut: 'name', content: 'Ali' },
      { shortcut: 'greet', content: 'Hello {{snippet:name}}!' },
      { shortcut: 'loopA', content: 'A->{{snippet:loopB}}' },
      { shortcut: 'loopB', content: 'B->{{snippet:loopA}}' },
    ]);

    expect(resolver.resolve('{{snippet:greet}}').text).toBe('Hello Ali!');
    expect(resolver.resolve('{{snippet:loopA}}').text).toBe('A->B->');
  });

  test('resolves persistent variables, defaults, and missing variables safely', () => {
    const resolver = new PlaceholderResolver();
    resolver.setPersistentVariables([{ name: 'MyName', value: 'Ali' }]);

    const res = resolver.resolve(
      'Hi {{var:myname|Guest}}, team={{var:team|Core}}, empty={{var:missing}}'
    );
    expect(res.text).toBe('Hi Ali, team=Core, empty=');
  });

  test('tracks cursorIndex accurately after prior variable expansion', () => {
    const resolver = new PlaceholderResolver();
    resolver.setPersistentVariables([{ name: 'user', value: 'Sam' }]);

    const res = resolver.resolve('Hello {{var:user}}, {{cursor}}bye!');
    expect(res.text).toBe('Hello Sam, bye!');
    expect(res.cursorIndex).toBe('Hello Sam, '.length);
  });

  test('resolves nested config paths', () => {
    const resolver = new PlaceholderResolver();
    const res = resolver.resolve('Mode={{config:modules.textExpansion.triggerMode}}', {
      config: { modules: { textExpansion: { triggerMode: 'tab' } } },
    });
    expect(res.text).toBe('Mode=tab');
  });

  test('resolves clipboard, selection, and form values with logic and cursor', () => {
    const resolver = new PlaceholderResolver();
    const template =
      'Hi {{uppercase:{{form:name|default=Guest}}}},\n' +
      'Clipboard: {{clipboard}}\n' +
      'Selected: {{selection}}\n' +
      '{{if: {{form:qty|default=1}} > 1}}Bulk ({{calc: {{form:qty|default=1}} * 10}}){{else}}Single{{endif}}\n' +
      '{{cursor}}Thanks!';

    const res = resolver.resolve(template, {
      clipboard: 'REF-42',
      selection: 'account',
      formValues: { name: 'ali', qty: '3' },
    });

    expect(res.text).toBe('Hi ALI,\nClipboard: REF-42\nSelected: account\nBulk (30)\nThanks!');
    expect(res.cursorIndex).toBe(
      'Hi ALI,\nClipboard: REF-42\nSelected: account\nBulk (30)\n'.length
    );
    expect(hasClipboardPlaceholder(template)).toBe(true);
    expect(hasClipboardPlaceholder('plain text')).toBe(false);
    expect(isValidPlaceholderToken('clipboard')).toBe(true);
    expect(isValidPlaceholderToken('selection')).toBe(true);
    expect(isValidPlaceholderToken('form:tier|type=select|options=Free,Pro')).toBe(true);
    expect(isValidPlaceholderToken('if: qty > 1')).toBe(true);
    expect(isValidPlaceholderToken('calc: 2 + 2')).toBe(true);
    expect(isValidPlaceholderToken('unknownToken')).toBe(false);
  });
});
