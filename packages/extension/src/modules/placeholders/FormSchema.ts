/**
 * Interactive Snippet Form schema parser and helper utilities (Phase 1 A5).
 * Supports tokens like:
 *  {{form:name}}
 *  {{form:name|type=text|label=Customer Name|default=Alex|required=true}}
 *  {{form:notes|type=textarea|label=Notes}}
 *  {{form:tier|type=select|options=Free,Pro,Team|default=Pro}}
 *  {{form:agree|type=checkbox|label=Include CTA|default=true|true=Yes|false=No}}
 *  {{form:due|type=date|label=Follow-up|default=today}}
 *  Shorthands: {{form:notes|textarea}}, {{form:agree|checkbox}}, {{form:due|date}}, {{form:tier|select:Free,Pro}}
 */

export type FormFieldType = 'text' | 'textarea' | 'select' | 'checkbox' | 'date';

export interface FormFieldDefinition {
  name: string;
  key: string; // lowercased canonical key
  type: FormFieldType;
  label: string;
  defaultValue: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  trueValue?: string;
  falseValue?: string;
}

function toDisplayLabel(name: string): string {
  return name
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatLocalDate(d: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function normalizeFieldType(raw?: string): FormFieldType {
  const t = (raw || '').trim().toLowerCase();
  if (t === 'textarea' || t === 'multiline') return 'textarea';
  if (t === 'select' || t === 'dropdown') return 'select';
  if (t === 'checkbox' || t === 'bool' || t === 'boolean') return 'checkbox';
  if (t === 'date') return 'date';
  return 'text';
}

export function parseFormToken(innerToken: string): FormFieldDefinition | null {
  const trimmed = String(innerToken || '').trim();
  if (!trimmed.toLowerCase().startsWith('form:')) return null;

  const spec = trimmed.slice('form:'.length).trim();
  if (!spec) return null;

  const parts = spec.split('|').map((p) => p.trim());
  const rawName = parts[0];
  if (!rawName) return null;

  let type: FormFieldType = 'text';
  let label = toDisplayLabel(rawName);
  let defaultValue = '';
  let placeholder = '';
  let required = false;
  let options: string[] | undefined;
  let trueValue = 'true';
  let falseValue = '';

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) {
      const lowerPart = part.toLowerCase();
      if (lowerPart === 'required') {
        required = true;
      } else if (lowerPart.startsWith('select:') || lowerPart.startsWith('dropdown:')) {
        type = 'select';
        const optStr = part.slice(part.indexOf(':') + 1);
        options = optStr
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);
      } else if (['text', 'textarea', 'multiline', 'select', 'dropdown', 'checkbox', 'date'].includes(lowerPart)) {
        type = normalizeFieldType(lowerPart);
      } else if (!defaultValue) {
        defaultValue = part;
      }
      continue;
    }

    const attrKey = part.slice(0, eqIdx).trim().toLowerCase();
    const attrVal = part.slice(eqIdx + 1).trim();

    switch (attrKey) {
      case 'type':
        type = normalizeFieldType(attrVal);
        break;
      case 'label':
        if (attrVal) label = attrVal;
        break;
      case 'default':
        defaultValue = attrVal;
        break;
      case 'placeholder':
        placeholder = attrVal;
        break;
      case 'required':
        required = ['true', '1', 'yes'].includes(attrVal.toLowerCase());
        break;
      case 'options':
        options = attrVal
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);
        if (type === 'text') type = 'select';
        break;
      case 'true':
      case 'checked':
        trueValue = attrVal;
        break;
      case 'false':
      case 'unchecked':
        falseValue = attrVal;
        break;
      default:
        break;
    }
  }

  if (type === 'select' && (!options || options.length === 0)) {
    options = ['Option 1', 'Option 2'];
  }
  if (type === 'select' && !defaultValue && options?.length) {
    defaultValue = options[0];
  }

  return {
    name: rawName,
    key: rawName.toLowerCase(),
    type,
    label,
    defaultValue,
    placeholder,
    required,
    options,
    trueValue,
    falseValue,
  };
}

export function extractFormFields(content: string): FormFieldDefinition[] {
  if (!content || typeof content !== 'string') return [];
  const fields: FormFieldDefinition[] = [];
  const seen = new Set<string>();
  const pattern = /{{\s*([^{}]+?)\s*}}/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(content)) !== null) {
    const def = parseFormToken(match[1]);
    if (def && !seen.has(def.key)) {
      seen.add(def.key);
      fields.push(def);
    }
  }
  return fields;
}

export function hasFormFields(content: string): boolean {
  return extractFormFields(content).length > 0;
}

export function resolveInitialFormValue(
  field: FormFieldDefinition,
  remembered?: Record<string, string>,
  now = new Date()
): string {
  if (remembered && Object.prototype.hasOwnProperty.call(remembered, field.key)) {
    return remembered[field.key];
  }
  if (field.type === 'date' && field.defaultValue.toLowerCase() === 'today') {
    return formatLocalDate(now);
  }
  if (field.type === 'checkbox') {
    const checked = ['true', '1', 'yes', 'checked'].includes(field.defaultValue.toLowerCase());
    return checked ? (field.trueValue ?? 'true') : (field.falseValue ?? '');
  }
  return field.defaultValue;
}
