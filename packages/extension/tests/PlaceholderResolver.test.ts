import { PlaceholderResolver } from '../src/modules/placeholders/PlaceholderResolver';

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
});
