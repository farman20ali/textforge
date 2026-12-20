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

  test('expands shortcut on Space trigger, positions cursor, and supports 1-key undo', () => {
    const engine = new TextExpansionEngine();
    engine.load([{ id: '1', shortcut: 'sig', content: 'best,\n{{cursor}}Ali' }]);

    const input = makeInput('Thanks sig');
    const event = makeKeyEvent({ key: ' ' });
    const matched = engine.processKeyEvent(event, input);

    expect(matched?.id).toBe('1');
    expect(input.value).toBe('Thanks best,\nAli');
    expect(input.selectionStart).toBe('Thanks best,\n'.length);
    expect(event.preventDefault).toHaveBeenCalled();

    expect(engine.canUndo(input)).toBe(true);
    expect(engine.undoLastExpansion(input)).toBe(true);
    expect(input.value).toBe('Thanks sig');
    expect(input.selectionStart).toBe('Thanks sig'.length);
    expect(engine.canUndo(input)).toBe(false);
  });

  test('ignores case by default while keeping saved snippet casing intact', () => {
    const engine = new TextExpansionEngine();
    engine.load([{ id: '1', shortcut: 'ty', content: 'Thank you' }]);

    const upperInput = makeInput('TY');
    engine.processKeyEvent(makeKeyEvent({ key: ' ' }), upperInput);
    expect(upperInput.value).toBe('Thank you');
  });

  test('propagates typed case when preserveCase is enabled', () => {
    const engine = new TextExpansionEngine();
    engine.setPreserveCase(true);
    engine.load([{ id: '1', shortcut: 'ty', content: 'thank you' }]);

    const capInput = makeInput('Ty');
    engine.processKeyEvent(makeKeyEvent({ key: ' ' }), capInput);
    expect(capInput.value).toBe('Thank you');

    const upperInput = makeInput('TY');
    engine.processKeyEvent(makeKeyEvent({ key: ' ' }), upperInput);
    expect(upperInput.value).toBe('THANK YOU');
  });

  test('resolves config placeholders during live expansion', () => {
    const engine = new TextExpansionEngine();
    engine.setConfig({ modules: { textExpansion: { triggerMode: 'space' } } });
    engine.load([{ id: '1', shortcut: 'cfg', content: 'trigger={{config:modules.textExpansion.triggerMode}}' }]);

    const input = makeInput('cfg');
    engine.processKeyEvent(makeKeyEvent({ key: ' ' }), input);
    expect(input.value).toBe('trigger=space');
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
