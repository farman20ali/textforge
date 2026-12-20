import { TextExpansionEngine } from '../src/modules/expansion/TextExpansionEngine';

function makeInput(value: string, selectionStart?: number) {
  const el: any = {
    value,
    selectionStart: selectionStart ?? value.length,
    selectionEnd: selectionStart ?? value.length,
    isContentEditable: false,
    setSelectionRange(start: number, end: number) {
      el.selectionStart = start;
      el.selectionEnd = end;
    },
    dispatchEvent() {
      return true;
    },
  };
  return el;
}

function makeKeyEvent(overrides: Partial<KeyboardEvent> = {}): KeyboardEvent {
  return {
    key: ' ',
    code: 'Space',
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    isComposing: false,
    keyCode: 32,
    preventDefault: jest.fn(),
    ...overrides,
  } as unknown as KeyboardEvent;
}

describe('TextExpansionEngine', () => {
  beforeAll(() => {
    (globalThis as any).Event = class {
      type: string;
      bubbles: boolean;
      constructor(type: string, init?: { bubbles?: boolean }) {
        this.type = type;
        this.bubbles = !!init?.bubbles;
      }
    };
  });

  test('expands shortcut on Space trigger and positions cursor', () => {
    const engine = new TextExpansionEngine();
    engine.load([{ id: '1', shortcut: 'sig', content: 'Best,\n{{cursor}}Ali' }]);

    const input = makeInput('Thanks sig');
    const event = makeKeyEvent({ key: ' ' });
    const matched = engine.processKeyEvent(event, input);

    expect(matched?.id).toBe('1');
    expect(input.value).toBe('Thanks Best,\nAli');
    expect(input.selectionStart).toBe('Thanks Best,\n'.length);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  test('supports immediate trigger mode via processInputEvent', () => {
    const engine = new TextExpansionEngine();
    engine.setTriggerMode('immediate');
    engine.load([{ id: '2', shortcut: 'brb', content: 'Be right back' }]);

    const input = makeInput('brb');
    expect(engine.processKeyEvent(makeKeyEvent({ key: 'b' }), input)).toBeNull();

    const matched = engine.processInputEvent({ isComposing: false } as unknown as Event, input);
    expect(matched?.id).toBe('2');
    expect(input.value).toBe('Be right back');
  });

  test('skips expansion during IME composition', () => {
    const engine = new TextExpansionEngine();
    engine.load([{ id: '1', shortcut: 'hello', content: 'Hello World' }]);

    const input = makeInput('hello');
    const matched = engine.processKeyEvent(
      makeKeyEvent({ key: ' ', isComposing: true, keyCode: 229 }),
      input
    );
    expect(matched).toBeNull();
    expect(input.value).toBe('hello');
  });

  test('respects caseSensitive and domainAllowed flags', () => {
    const engine = new TextExpansionEngine();
    engine.load([{ id: '1', shortcut: 'Sig', content: 'Signature' }]);
    engine.setCaseSensitive(true);

    const lowerInput = makeInput('sig');
    expect(engine.processKeyEvent(makeKeyEvent({ key: ' ' }), lowerInput)).toBeNull();

    const exactInput = makeInput('Sig');
    engine.setDomainAllowed(false);
    expect(engine.processKeyEvent(makeKeyEvent({ key: ' ' }), exactInput)).toBeNull();

    engine.setDomainAllowed(true);
    expect(engine.processKeyEvent(makeKeyEvent({ key: ' ' }), exactInput)?.id).toBe('1');
  });
});
