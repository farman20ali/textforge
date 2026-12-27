/**
 * Shadow-DOM Interactive Snippet Form Modal (Phase 1 A5).
 * CSP-safe: uses adoptedStyleSheets, document.createElement, and textContent only (zero inline styles / innerHTML).
 */

import { FormFieldDefinition, resolveInitialFormValue } from '../placeholders/FormSchema';

const FORM_MODAL_CSS = `
:host {
  all: initial;
}
.tf-form-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  z-index: 2147483647;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
.tf-form-dialog {
  width: min(480px, 94vw);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  color: #1e293b;
  border-radius: 14px;
  border: 1px solid #cbd5e1;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
  overflow: hidden;
}
.tf-form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 18px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}
.tf-form-title {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}
.tf-form-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #4338ca;
  background: #e0e7ff;
  padding: 2px 8px;
  border-radius: 6px;
}
.tf-form-close {
  background: none;
  border: none;
  font-size: 18px;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
}
.tf-form-close:hover {
  background: #e2e8f0;
  color: #0f172a;
}
.tf-form-body {
  padding: 16px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.tf-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.tf-field-label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}
.tf-required-mark {
  color: #dc2626;
  margin-left: 3px;
}
.tf-input,
.tf-textarea,
.tf-select {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 14px;
  font-family: inherit;
  color: #0f172a;
  background: #ffffff;
}
.tf-textarea {
  resize: vertical;
  min-height: 76px;
}
.tf-input:focus,
.tf-textarea:focus,
.tf-select:focus {
  outline: 2px solid #6366f1;
  border-color: #6366f1;
}
.tf-checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #1e293b;
  padding: 4px 0;
}
.tf-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #4f46e5;
}
.tf-error-msg {
  font-size: 12px;
  color: #dc2626;
  min-height: 16px;
}
.tf-form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 18px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}
.tf-footer-hint {
  font-size: 11px;
  color: #64748b;
}
.tf-footer-actions {
  display: flex;
  gap: 8px;
}
.tf-btn {
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  font-family: inherit;
}
.tf-btn-secondary {
  background: #ffffff;
  color: #334155;
  border-color: #cbd5e1;
}
.tf-btn-secondary:hover {
  background: #f1f5f9;
}
.tf-btn-primary {
  background: #4f46e5;
  color: #ffffff;
}
.tf-btn-primary:hover {
  background: #4338ca;
}
`;

export interface FormModalOptions {
  shortcut: string;
  fields: FormFieldDefinition[];
  rememberedValues?: Record<string, string>;
  onSubmit: (values: Record<string, string>) => void;
  onCancel?: () => void;
}

export class FormModal {
  private host: HTMLElement | null = null;
  private onCancelCallback: (() => void) | null = null;

  isOpen(): boolean {
    return this.host !== null;
  }

  open(options: FormModalOptions) {
    this.close(false);
    this.onCancelCallback = options.onCancel || null;

    this.host = document.createElement('div');
    this.host.setAttribute('data-textforge-form-modal', 'true');
    const shadow = this.host.attachShadow({ mode: 'open' });

    if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in shadow) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(FORM_MODAL_CSS);
      shadow.adoptedStyleSheets = [sheet];
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'tf-form-backdrop';
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) this.close(true);
    });

    const dialog = document.createElement('form');
    dialog.className = 'tf-form-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', `Fill snippet ${options.shortcut}`);

    // Header
    const header = document.createElement('div');
    header.className = 'tf-form-header';

    const titleWrap = document.createElement('div');
    const title = document.createElement('span');
    title.className = 'tf-form-title';
    title.textContent = 'Fill Snippet ';
    const badge = document.createElement('span');
    badge.className = 'tf-form-badge';
    badge.textContent = options.shortcut;
    titleWrap.append(title, badge);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tf-form-close';
    closeBtn.setAttribute('aria-label', 'Close form');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.close(true));

    header.append(titleWrap, closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'tf-form-body';

    const controls = new Map<
      string,
      {
        field: FormFieldDefinition;
        el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      }
    >();

    let firstInput: HTMLElement | null = null;
    const now = new Date();

    for (const field of options.fields) {
      const wrap = document.createElement('div');
      wrap.className = 'tf-field';
      const initialVal = resolveInitialFormValue(field, options.rememberedValues, now);
      const inputId = `tf-field-${field.key}`;

      if (field.type === 'checkbox') {
        const checkRow = document.createElement('label');
        checkRow.className = 'tf-checkbox-row';
        checkRow.setAttribute('for', inputId);

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = inputId;
        cb.className = 'tf-checkbox';
        const trueVal = field.trueValue ?? 'true';
        cb.checked = initialVal === trueVal || ['true', '1', 'yes'].includes(initialVal.toLowerCase());

        const labelText = document.createElement('span');
        labelText.textContent = field.label;

        checkRow.append(cb, labelText);
        wrap.appendChild(checkRow);
        controls.set(field.key, { field, el: cb });
        if (!firstInput) firstInput = cb;
      } else {
        const label = document.createElement('label');
        label.className = 'tf-field-label';
        label.setAttribute('for', inputId);
        label.textContent = field.label;
        if (field.required) {
          const req = document.createElement('span');
          req.className = 'tf-required-mark';
          req.textContent = '*';
          label.appendChild(req);
        }
        wrap.appendChild(label);

        if (field.type === 'textarea') {
          const ta = document.createElement('textarea');
          ta.id = inputId;
          ta.className = 'tf-textarea';
          ta.value = initialVal;
          if (field.placeholder) ta.placeholder = field.placeholder;
          wrap.appendChild(ta);
          controls.set(field.key, { field, el: ta });
          if (!firstInput) firstInput = ta;
        } else if (field.type === 'select') {
          const sel = document.createElement('select');
          sel.id = inputId;
          sel.className = 'tf-select';
          for (const optVal of field.options || []) {
            const opt = document.createElement('option');
            opt.value = optVal;
            opt.textContent = optVal;
            sel.appendChild(opt);
          }
          if (initialVal && (field.options || []).includes(initialVal)) {
            sel.value = initialVal;
          }
          wrap.appendChild(sel);
          controls.set(field.key, { field, el: sel });
          if (!firstInput) firstInput = sel;
        } else {
          const inp = document.createElement('input');
          inp.id = inputId;
          inp.type = field.type === 'date' ? 'date' : 'text';
          inp.className = 'tf-input';
          inp.value = initialVal;
          if (field.placeholder) inp.placeholder = field.placeholder;
          wrap.appendChild(inp);
          controls.set(field.key, { field, el: inp });
          if (!firstInput) firstInput = inp;
        }
      }

      body.appendChild(wrap);
    }

    const errorMsg = document.createElement('div');
    errorMsg.className = 'tf-error-msg';
    errorMsg.setAttribute('role', 'alert');
    body.appendChild(errorMsg);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'tf-form-footer';

    const hint = document.createElement('span');
    hint.className = 'tf-footer-hint';
    hint.textContent = 'Ctrl+Enter Insert · Esc Cancel';

    const actions = document.createElement('div');
    actions.className = 'tf-footer-actions';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'tf-btn tf-btn-secondary';
    resetBtn.textContent = 'Defaults';
    resetBtn.addEventListener('click', () => {
      const resetNow = new Date();
      for (const { field, el } of controls.values()) {
        const defVal = resolveInitialFormValue(field, undefined, resetNow);
        if (field.type === 'checkbox') {
          const cb = el as HTMLInputElement;
          const trueVal = field.trueValue ?? 'true';
          cb.checked = defVal === trueVal || ['true', '1', 'yes'].includes(defVal.toLowerCase());
        } else {
          el.value = defVal;
        }
      }
      errorMsg.textContent = '';
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'tf-btn tf-btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => this.close(true));

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'tf-btn tf-btn-primary';
    submitBtn.textContent = 'Insert';

    actions.append(resetBtn, cancelBtn, submitBtn);
    footer.append(hint, actions);

    dialog.append(header, body, footer);
    backdrop.appendChild(dialog);
    shadow.appendChild(backdrop);
    document.documentElement.appendChild(this.host);

    const submitForm = () => {
      const values: Record<string, string> = {};
      for (const { field, el } of controls.values()) {
        if (field.type === 'checkbox') {
          const cb = el as HTMLInputElement;
          values[field.key] = cb.checked ? (field.trueValue ?? 'true') : (field.falseValue ?? '');
        } else {
          const val = el.value;
          if (field.required && !val.trim()) {
            errorMsg.textContent = `${field.label} is required.`;
            el.focus();
            return;
          }
          values[field.key] = val;
        }
      }
      this.close(false);
      options.onSubmit(values);
    };

    dialog.addEventListener('submit', (e) => {
      e.preventDefault();
      submitForm();
    });

    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        submitForm();
      }
    });

    setTimeout(() => firstInput?.focus(), 0);
  }

  close(notifyCancel = true) {
    if (this.host) {
      this.host.remove();
      this.host = null;
      if (notifyCancel) {
        this.onCancelCallback?.();
      }
    }
  }
}
