import {
  evaluateExpression,
  evaluateTemplateLogic,
} from '../src/modules/placeholders/SafeTemplateEvaluator';
import {
  extractFormFields,
  resolveInitialFormValue,
} from '../src/modules/placeholders/FormSchema';

describe('SafeTemplateEvaluator (zero eval)', () => {
  test('evaluates arithmetic with precedence, parentheses, and division by zero', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateExpression('10 / 0')).toBe(0);
    expect(evaluateExpression('round(19.95 * 1.0825, 2)', {})).toBe(21.6);
  });

  test('evaluates comparisons, boolean operators, and built-in string functions', () => {
    const scope = { plan: 'Pro', seats: 5, active: true };
    expect(evaluateExpression('plan == "Pro" and seats >= 5', scope)).toBe(true);
    expect(evaluateExpression('not active or seats < 2', scope)).toBe(false);
    expect(evaluateExpression('contains("Hello World", "world")', {})).toBe(true);
    expect(evaluateExpression('upper(trim("  ali  "))', {})).toBe('ALI');
  });

  test('blocks prototype property lookups safely', () => {
    expect(evaluateExpression('__proto__', {})).toBe('');
    expect(evaluateExpression('constructor.name', {})).toBe('');
  });

  test('evaluates nested if/elseif/else and repeat blocks', () => {
    const tpl =
      '{{if: tier == "pro"}}Pro: {{repeat: count}}#{{index1}}{{if: index1 < count}}, {{endif}}{{endrepeat}}' +
      '{{elseif: tier == "team"}}Team{{else}}Free{{endif}}';

    expect(evaluateTemplateLogic(tpl, { tier: 'pro', count: 3 })).toBe('Pro: #1, #2, #3');
    expect(evaluateTemplateLogic(tpl, { tier: 'team', count: 2 })).toBe('Team');
    expect(evaluateTemplateLogic(tpl, { tier: 'free', count: 2 })).toBe('Free');
  });

  test('caps repeat iterations to protect against runaway loops', () => {
    const out = evaluateTemplateLogic('{{repeat: 9999}}x{{endrepeat}}', {});
    expect(out.length).toBe(200);
  });
});

describe('FormSchema', () => {
  test('parses text, textarea, select, checkbox, and date fields including shorthands', () => {
    const content = [
      'Hi {{form:customer|label=Customer Name|required=true}}',
      'Plan: {{form:plan|select:Free,Pro,Team|default=Pro}}',
      'Notes: {{form:notes|textarea}}',
      'Rush: {{form:rush|checkbox|true=URGENT|false=Normal|default=true}}',
      'Due: {{form:due|date|default=today}}',
      'Repeat ref: {{form:customer}}',
    ].join('\n');

    const fields = extractFormFields(content);
    expect(fields).toHaveLength(5);
    expect(fields[0]).toMatchObject({ name: 'customer', type: 'text', required: true });
    expect(fields[1]).toMatchObject({
      name: 'plan',
      type: 'select',
      options: ['Free', 'Pro', 'Team'],
      defaultValue: 'Pro',
    });
    expect(fields[2]).toMatchObject({ name: 'notes', type: 'textarea' });
    expect(fields[3]).toMatchObject({ name: 'rush', type: 'checkbox', trueValue: 'URGENT', falseValue: 'Normal' });
    expect(fields[4]).toMatchObject({ name: 'due', type: 'date', defaultValue: 'today' });

    const fixedDate = new Date(2026, 11, 26);
    expect(resolveInitialFormValue(fields[4], undefined, fixedDate)).toBe('2026-12-26');
    expect(resolveInitialFormValue(fields[3], undefined, fixedDate)).toBe('URGENT');
    expect(resolveInitialFormValue(fields[1], { plan: 'Team' }, fixedDate)).toBe('Team');
  });
});
