/**
 * Shadow-DOM Command Palette overlay for searching and inserting snippets on any page.
 */

import type { StoredSnippet } from '@textforge/shared';

const PALETTE_CSS = `
:host {
  all: initial;
}
.tf-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 2147483647;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
.tf-palette {
  width: min(560px, 92vw);
  background: #ffffff;
  color: #1e293b;
  border-radius: 14px;
  border: 1px solid #cbd5e1;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
  overflow: hidden;
}
.tf-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.tf-brand {
  font-weight: 700;
  font-size: 13px;
  color: #4f46e5;
}
.tf-search {
  flex: 1;
  border: none;
  outline: none;
  font-size: 15px;
  background: transparent;
  color: #1e293b;
  font-family: inherit;
}
.tf-kbd {
  font-size: 11px;
  color: #64748b;
  background: #e2e8f0;
  padding: 2px 6px;
  border-radius: 4px;
}
.tf-list {
  max-height: 340px;
  overflow-y: auto;
  padding: 6px;
}
.tf-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
}
.tf-item.active,
.tf-item:hover {
  background: #eef2ff;
}
.tf-item-main {
  min-width: 0;
  flex: 1;
}
.tf-shortcut {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #4338ca;
  background: #e0e7ff;
  padding: 2px 7px;
  border-radius: 5px;
  display: inline-block;
  margin-bottom: 3px;
}
.tf-preview {
  font-size: 13px;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tf-empty {
  padding: 28px 16px;
  text-align: center;
  color: #64748b;
  font-size: 14px;
}
.tf-footer {
  display: flex;
  justify-content: space-between;
  padding: 8px 14px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 11px;
  color: #64748b;
}
`;

export class CommandPalette {
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private snippets: StoredSnippet[] = [];
  private filtered: StoredSnippet[] = [];
  private activeIndex = 0;
  private onSelectCallback: ((snippet: StoredSnippet) => void) | null = null;
  private onCloseCallback: (() => void) | null = null;

  open(
    snippets: StoredSnippet[],
    onSelect: (snippet: StoredSnippet) => void,
    onClose?: () => void
  ) {
    this.close();
    this.snippets = snippets || [];
    this.filtered = [...this.snippets];
    this.activeIndex = 0;
    this.onSelectCallback = onSelect;
    this.onCloseCallback = onClose || null;

    this.host = document.createElement('div');
    this.host.setAttribute('data-textforge-palette', 'true');
    this.shadow = this.host.attachShadow({ mode: 'open' });

    if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in this.shadow) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(PALETTE_CSS);
      this.shadow.adoptedStyleSheets = [sheet];
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'tf-backdrop';
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) this.close();
    });

    const palette = document.createElement('div');
    palette.className = 'tf-palette';
    palette.setAttribute('role', 'dialog');
    palette.setAttribute('aria-modal', 'true');
    palette.setAttribute('aria-label', 'TextForge Quick Palette');

    const header = document.createElement('div');
    header.className = 'tf-header';

    const brand = document.createElement('span');
    brand.className = 'tf-brand';
    brand.textContent = '⚡ TextForge';

    const input = document.createElement('input');
    input.className = 'tf-search';
    input.type = 'text';
    input.placeholder = 'Search snippets by shortcut, content, or tag...';

    const esc = document.createElement('span');
    esc.className = 'tf-kbd';
    esc.textContent = 'ESC';

    header.append(brand, input, esc);

    const list = document.createElement('div');
    list.className = 'tf-list';

    const footer = document.createElement('div');
    footer.className = 'tf-footer';
    footer.textContent = '↑↓ Navigate · Enter Insert · Esc Close';

    palette.append(header, list, footer);
    backdrop.appendChild(palette);
    this.shadow.appendChild(backdrop);
    document.documentElement.appendChild(this.host);

    const renderList = () => {
      list.innerHTML = '';
      if (this.filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'tf-empty';
        empty.textContent = 'No matching snippets found';
        list.appendChild(empty);
        return;
      }

      this.filtered.slice(0, 25).forEach((sn, idx) => {
        const row = document.createElement('div');
        row.className = `tf-item${idx === this.activeIndex ? ' active' : ''}`;

        const main = document.createElement('div');
        main.className = 'tf-item-main';

        const sc = document.createElement('div');
        sc.className = 'tf-shortcut';
        sc.textContent = sn.shortcut;

        const prev = document.createElement('div');
        prev.className = 'tf-preview';
        prev.textContent = String(sn.content || '').replace(/\s+/g, ' ').trim();

        main.append(sc, prev);
        row.appendChild(main);

        row.addEventListener('mousedown', (e) => {
          e.preventDefault();
          this.selectSnippet(sn);
        });

        list.appendChild(row);
      });
    };

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      this.filtered = !q
        ? [...this.snippets]
        : this.snippets.filter(
            (s) =>
              s.shortcut.toLowerCase().includes(q) ||
              s.content.toLowerCase().includes(q) ||
              (s.description || '').toLowerCase().includes(q) ||
              (s.tags || []).some((t: string) => t.toLowerCase().includes(q))
          );
      this.activeIndex = 0;
      renderList();
    });

    input.addEventListener('keydown', (e) => {
      const max = Math.min(this.filtered.length, 25);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (max > 0) {
          this.activeIndex = (this.activeIndex + 1) % max;
          renderList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (max > 0) {
          this.activeIndex = (this.activeIndex - 1 + max) % max;
          renderList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const chosen = this.filtered[this.activeIndex];
        if (chosen) this.selectSnippet(chosen);
      }
    });

    renderList();
    setTimeout(() => input.focus(), 0);
  }

  private selectSnippet(snippet: StoredSnippet) {
    const cb = this.onSelectCallback;
    this.close(false);
    cb?.(snippet);
  }

  close(notifyClose = true) {
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
      if (notifyClose) {
        this.onCloseCallback?.();
      }
    }
  }
}
