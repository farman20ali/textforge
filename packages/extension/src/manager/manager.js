// Manager JavaScript
import {
  detectSnippetDuplicates,
  parseImportedSnippets,
  serializeSnippetsToCsv,
  serializeSnippetsToEspansoYaml,
} from '../modules/importExport/ImportExportModule';
import { searchSnippets } from '../modules/search/FuzzySearch';
import {
  hasClipboardPlaceholder,
  isValidPlaceholderToken,
} from '../modules/placeholders/PlaceholderResolver';
import { readClipboardTextSafe } from '../modules/placeholders/ClipboardHelper';

class SnippetManager {
  constructor() {
    this.snippets = [];
    this.trashedSnippets = [];
    this.filteredSnippets = [];
    this.selectedIds = new Set();
    this.duplicateIds = new Set();
    this.showDuplicatesOnly = false;
    this.currentFolder = 'all';
    this.currentTag = null;
    this.sortBy = 'updated';
    this.variables = [];
    this.editingId = null;
    this.isSavingSnippet = false;
    this.hasLoadedOnce = false;
    this.loadRequestId = 0;
    this.pendingEditId = null;
    this.pendingCreate = false;
    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.applyInitialSearchFromUrl();
    this.renderVersion();
    await this.loadSnippets();
    if (this.pendingEditId) {
      const id = this.pendingEditId;
      this.pendingEditId = null;
      try {
        await this.editSnippet(id);
      } catch {}
    } else if (this.pendingCreate) {
      this.pendingCreate = false;
      this.showCreateModal();
    }
    await this.loadStats();
    await this.loadVariables();
    this.renderSnippets();
    this.renderTags();
    this.updateCounts();
  }

  renderVersion() {
    try {
      const el = document.getElementById('versionLabel');
      if (!el) return;
      const version = chrome?.runtime?.getManifest?.()?.version;
      if (version) el.textContent = `v${version}`;
    } catch {}
  }

  applyInitialSearchFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const shouldFocus = params.get('search') === '1' || window.location.hash === '#search';
      const query = params.get('q') || '';
      const editId = params.get('edit') || params.get('editId') || '';
      if (editId) this.pendingEditId = editId;
      if (params.get('create') === '1') this.pendingCreate = true;
      if (!shouldFocus && !query) return;

      const searchInput = document.getElementById('search-input');
      if (!searchInput) return;
      if (query) {
        searchInput.value = query;
        this.handleSearch();
      }
      if (shouldFocus) searchInput.focus();
    } catch {}
  }

  setupEventListeners() {
    const searchInput = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search-btn');
    searchInput.addEventListener('input', () => {
      clearBtn?.classList.toggle('hidden', !searchInput.value);
      this.handleSearch();
    });
    clearBtn?.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.classList.add('hidden');
      this.handleSearch();
      searchInput.focus();
    });

    document.getElementById('sort-select')?.addEventListener('change', (e) => {
      this.sortBy = e.target.value || 'updated';
      this.applyCurrentFilters();
      this.renderSnippets();
    });

    document.getElementById('new-snippet-btn').addEventListener('click', this.showCreateModal.bind(this));
    document.getElementById('create-first-snippet').addEventListener('click', this.showCreateModal.bind(this));
    document.getElementById('import-btn').addEventListener('click', this.handleImport.bind(this));
    document.getElementById('export-btn').addEventListener('click', this.handleExport.bind(this));
    document.getElementById('export-csv-btn')?.addEventListener('click', this.handleExportCsv.bind(this));
    document.getElementById('export-yaml-btn')?.addEventListener('click', this.handleExportYaml.bind(this));
    document.getElementById('duplicates-filter-btn')?.addEventListener('click', () => {
      this.showDuplicatesOnly = !this.showDuplicatesOnly;
      document
        .getElementById('duplicates-filter-btn')
        ?.classList.toggle('btn-dup-active', this.showDuplicatesOnly);
      this.applyCurrentFilters();
      this.renderSnippets();
    });

    document.getElementById('bulk-select-all-btn')?.addEventListener('click', () => {
      this.filteredSnippets.forEach((s) => this.selectedIds.add(s.id));
      this.updateBulkBar();
      this.renderSnippets();
    });
    document.getElementById('bulk-clear-btn')?.addEventListener('click', () => {
      this.selectedIds.clear();
      this.updateBulkBar();
      this.renderSnippets();
    });
    document.getElementById('bulk-move-btn')?.addEventListener('click', () => this.bulkMoveFolder());
    document.getElementById('bulk-tag-btn')?.addEventListener('click', () => this.bulkAddTag());
    document.getElementById('bulk-fav-btn')?.addEventListener('click', () => this.bulkToggleFavorite());
    document.getElementById('bulk-delete-btn')?.addEventListener('click', () => this.bulkTrashSelected());
    document.getElementById('bulk-restore-btn')?.addEventListener('click', () => this.bulkRestoreSelected());
    document.getElementById('bulk-perm-delete-btn')?.addEventListener('click', () => this.bulkPermDeleteSelected());
    document.getElementById('empty-trash-btn')?.addEventListener('click', () => this.emptyTrash());

    document.getElementById('settings-btn').addEventListener('click', this.openSettings.bind(this));

    document.getElementById('modal-close').addEventListener('click', this.hideModal.bind(this));
    document.getElementById('cancel-btn').addEventListener('click', this.hideModal.bind(this));
    document.getElementById('snippet-form').addEventListener('submit', this.handleSubmit.bind(this));
    document.getElementById('preview-btn').addEventListener('click', this.handlePreview.bind(this));

    document.addEventListener('click', this.handleFolderClick.bind(this));

    document.addEventListener('change', (e) => {
      if (e.target?.classList?.contains('snippet-select-cb')) {
        const id = e.target.getAttribute('data-id');
        if (!id) return;
        if (e.target.checked) this.selectedIds.add(id);
        else this.selectedIds.delete(id);
        e.target.closest('.snippet-card')?.classList.toggle('selected', e.target.checked);
        this.updateBulkBar();
      }
    });

    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.(
        '.copy-snippet-btn, .favorite-btn, .edit-btn, .duplicate-btn, .delete-btn, .restore-btn, .perm-delete-btn'
      );
      if (!btn) return;
      const snippetId = btn.getAttribute('data-id');
      if (!snippetId) return;

      if (btn.classList.contains('copy-snippet-btn')) {
        this.copyResolvedSnippet(snippetId, btn);
      } else if (btn.classList.contains('favorite-btn')) {
        this.toggleFavorite(snippetId);
      } else if (btn.classList.contains('edit-btn')) {
        this.editSnippet(snippetId);
      } else if (btn.classList.contains('duplicate-btn')) {
        this.duplicateSnippet(snippetId);
      } else if (btn.classList.contains('delete-btn')) {
        this.deleteSnippet(snippetId);
      } else if (btn.classList.contains('restore-btn')) {
        this.restoreSnippet(snippetId);
      } else if (btn.classList.contains('perm-delete-btn')) {
        this.permanentlyDeleteSnippet(snippetId);
      }
    });

    document.getElementById('snippet-modal').addEventListener('click', (e) => {
      if (e.target.id === 'snippet-modal') {
        this.hideModal();
      }
    });
  }

  async copyResolvedSnippet(id, buttonEl) {
    const snippet = this.snippets.find((s) => s.id === id);
    if (!snippet) return;
    try {
      const clipboard = hasClipboardPlaceholder(snippet.content)
        ? await readClipboardTextSafe()
        : '';
      const res = await chrome.runtime.sendMessage({
        type: 'RESOLVE_CONTENT',
        payload: { content: snippet.content, clipboard },
      });
      const text = res?.success ? res.data.text : snippet.content;
      await navigator.clipboard.writeText(text);
      if (buttonEl) {
        const orig = buttonEl.textContent;
        buttonEl.textContent = '✔';
        buttonEl.classList.add('btn-copied');
        setTimeout(() => {
          buttonEl.textContent = orig;
          buttonEl.classList.remove('btn-copied');
        }, 1200);
      }
      this.showToast('Copied resolved snippet', 'success');
    } catch {
      this.showToast('Failed to copy snippet', 'error');
    }
  }

  async loadSnippets(options = {}) {
    const reqId = ++this.loadRequestId;
    const showOverlay = !options.silent && !this.hasLoadedOnce;
    try {
      if (showOverlay) this.showLoading();
      const [response, trashResponse] = await Promise.all([
        chrome.runtime.sendMessage({ type: 'GET_SNIPPETS' }),
        chrome.runtime.sendMessage({ type: 'GET_TRASH' }),
      ]);
      if (reqId !== this.loadRequestId) return;
      if (response?.success) {
        this.snippets = response.data || [];
        this.trashedSnippets = trashResponse?.success ? trashResponse.data || [] : [];
        const dupInfo = detectSnippetDuplicates(this.snippets);
        this.duplicateIds = dupInfo.duplicateIds;
        this.updateDuplicatesButton();
        this.hasLoadedOnce = true;
        this.applyCurrentFilters();
      } else if (!this.hasLoadedOnce) {
        this.snippets = [];
        this.trashedSnippets = [];
        this.filteredSnippets = [];
      }
    } catch (error) {
      if (reqId !== this.loadRequestId) return;
      console.error('Failed to load snippets:', error);
      this.showToast('Failed to load snippets', 'error');
    } finally {
      if (showOverlay) this.hideLoading();
    }
  }

  updateDuplicatesButton() {
    const btn = document.getElementById('duplicates-filter-btn');
    const countEl = document.getElementById('duplicates-count');
    if (!btn || !countEl) return;
    const count = this.duplicateIds.size;
    countEl.textContent = String(count);
    btn.classList.toggle('hidden', count === 0 && !this.showDuplicatesOnly);
    if (count === 0 && this.showDuplicatesOnly) {
      this.showDuplicatesOnly = false;
      btn.classList.remove('btn-dup-active');
    }
  }

  async loadStats() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
      if (response?.success) {
        this.updateStatsDisplay(response.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  async loadVariables() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_VARIABLES' });
      this.variables = res?.success ? res.data || [] : [];
      this.renderVariableList();
    } catch {
      this.variables = [];
    }
  }

  applyCurrentFilters() {
    const inTrash = this.currentFolder === 'trash';
    let base = inTrash ? [...this.trashedSnippets] : [...this.snippets];
    if (!inTrash) {
      if (this.currentTag) {
        base = base.filter((s) => Array.isArray(s.tags) && s.tags.includes(this.currentTag));
      } else {
        switch (this.currentFolder) {
          case 'all':
            break;
          case 'recent':
            base = this.getRecentSnippets();
            break;
          case 'favorites':
            base = this.getFavoriteSnippets();
            break;
          default:
            base = base.filter((s) => s.folder === this.currentFolder);
        }
      }
      if (this.showDuplicatesOnly) {
        base = base.filter((s) => this.duplicateIds.has(s.id));
      }
    }

    const query = (document.getElementById('search-input')?.value || '').trim();
    if (query) {
      this.filteredSnippets = searchSnippets(base, query);
      return;
    }

    base.sort((a, b) => {
      switch (this.sortBy) {
        case 'usage':
          return (b.usageCount || 0) - (a.usageCount || 0);
        case 'shortcut':
          return String(a.shortcut || '').localeCompare(String(b.shortcut || ''));
        case 'newest':
          return (b.createdAt || 0) - (a.createdAt || 0);
        case 'updated':
        default:
          return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
      }
    });

    this.filteredSnippets = base;
  }

  updateBulkBar() {
    const bar = document.getElementById('bulk-bar');
    const countEl = document.getElementById('bulk-selected-count');
    const activeActions = document.getElementById('bulk-active-actions');
    const trashActions = document.getElementById('bulk-trash-actions');
    if (!bar || !countEl) return;

    const visibleIds = new Set(this.filteredSnippets.map((s) => s.id));
    for (const id of Array.from(this.selectedIds)) {
      if (!visibleIds.has(id)) this.selectedIds.delete(id);
    }

    const count = this.selectedIds.size;
    bar.classList.toggle('hidden', count === 0);
    countEl.textContent = `${count} selected`;

    const inTrash = this.currentFolder === 'trash';
    activeActions?.classList.toggle('hidden', inTrash);
    trashActions?.classList.toggle('hidden', !inTrash);
  }

  renderSnippets() {
    const grid = document.getElementById('snippet-grid');
    const emptyState = document.getElementById('empty-state');
    const trashBanner = document.getElementById('trash-banner');
    const tabVariables = document.getElementById('tab-variables');
    const onVariablesTab = tabVariables?.classList.contains('active');

    if (onVariablesTab) return;

    const inTrash = this.currentFolder === 'trash';
    trashBanner?.classList.toggle('hidden', !inTrash || this.trashedSnippets.length === 0);
    this.updateBulkBar();

    if (this.filteredSnippets.length === 0) {
      grid.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    grid.classList.remove('hidden');
    emptyState.classList.add('hidden');

    const fragment = document.createDocumentFragment();
    this.filteredSnippets.forEach((snippet) => {
      const id = String(snippet.id ?? '');
      const isSelected = this.selectedIds.has(id);
      const card = document.createElement('div');
      card.className = `snippet-card${isSelected ? ' selected' : ''}`;
      card.setAttribute('data-id', id);

      const topSection = document.createElement('div');
      const header = document.createElement('div');
      header.className = 'snippet-header';

      const shortcutWrap = document.createElement('div');
      shortcutWrap.className = 'snippet-shortcut-wrap';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'snippet-select-cb';
      cb.setAttribute('data-id', id);
      cb.setAttribute('aria-label', `Select ${snippet.shortcut}`);
      cb.checked = isSelected;
      shortcutWrap.appendChild(cb);

      const shortcutEl = document.createElement('div');
      shortcutEl.className = 'snippet-shortcut';
      shortcutEl.textContent = String(snippet.shortcut ?? '');
      shortcutWrap.appendChild(shortcutEl);

      if (snippet.folder && snippet.folder !== 'default') {
        const folderPill = document.createElement('span');
        folderPill.className = 'snippet-folder-pill';
        folderPill.textContent = String(snippet.folder);
        shortcutWrap.appendChild(folderPill);
      }

      if (!inTrash && this.duplicateIds.has(id)) {
        const dupPill = document.createElement('span');
        dupPill.className = 'snippet-dup-pill';
        dupPill.textContent = 'Duplicate';
        shortcutWrap.appendChild(dupPill);
      }

      const actions = document.createElement('div');
      actions.className = 'snippet-actions';

      const makeActionBtn = (cls, title, ariaLabel, text) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = cls;
        btn.setAttribute('data-id', id);
        btn.title = title;
        btn.setAttribute('aria-label', ariaLabel);
        btn.textContent = text;
        return btn;
      };

      if (inTrash) {
        actions.append(
          makeActionBtn('action-btn restore-btn', 'Restore snippet', 'Restore snippet', '↩️'),
          makeActionBtn('action-btn perm-delete-btn', 'Delete forever', 'Delete forever', '❌')
        );
      } else {
        actions.append(
          makeActionBtn('action-btn copy-snippet-btn', 'Copy resolved text', 'Copy resolved text', '📋'),
          makeActionBtn(
            `action-btn favorite-btn${snippet.favorite ? ' fav-active' : ''}`,
            'Toggle favorite',
            'Toggle favorite',
            snippet.favorite ? '★' : '☆'
          ),
          makeActionBtn('action-btn edit-btn', 'Edit', 'Edit snippet', '✏️'),
          makeActionBtn('action-btn duplicate-btn', 'Duplicate', 'Duplicate snippet', '📄'),
          makeActionBtn('action-btn delete-btn', 'Move to Trash', 'Move snippet to Trash', '🗑️')
        );
      }

      header.append(shortcutWrap, actions);
      topSection.appendChild(header);

      if (snippet.description) {
        const descEl = document.createElement('div');
        descEl.className = 'snippet-desc';
        descEl.textContent = String(snippet.description);
        topSection.appendChild(descEl);
      }

      const contentEl = document.createElement('div');
      contentEl.className = 'snippet-content';
      contentEl.textContent = this.truncateContent(snippet.content || '');
      topSection.appendChild(contentEl);

      const footer = document.createElement('div');
      footer.className = 'snippet-footer';

      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'snippet-tags';
      (snippet.tags || []).forEach((tag) => {
        const tagSpan = document.createElement('span');
        tagSpan.className = 'snippet-tag';
        tagSpan.textContent = String(tag);
        tagsWrap.appendChild(tagSpan);
      });

      const usageEl = document.createElement('div');
      usageEl.className = 'usage-count';
      usageEl.textContent = `${snippet.usageCount || 0} uses`;

      footer.append(tagsWrap, usageEl);
      card.append(topSection, footer);
      fragment.appendChild(card);
    });

    grid.replaceChildren(fragment);
  }

  renderTags() {
    const tagList = document.getElementById('tag-list');
    const allTags = [...new Set(this.snippets.flatMap((s) => s.tags || []))];

    const fragment = document.createDocumentFragment();
    allTags.forEach((tag) => {
      const span = document.createElement('span');
      span.className = `tag-item${this.currentTag === tag ? ' active' : ''}`;
      span.setAttribute('data-tag', String(tag));
      span.textContent = String(tag);
      fragment.appendChild(span);
    });
    tagList.replaceChildren(fragment);

    tagList.onclick = (e) => {
      const target = e.target;
      if (target.classList?.contains('tag-item')) {
        const tag = target.dataset.tag;
        this.filterByTag(this.currentTag === tag ? null : tag);
      }
    };
  }

  updateCounts() {
    const setCount = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(value);
    };
    setCount('all-count', this.snippets.length);
    setCount('recent-count', this.getRecentSnippets().length);
    setCount('favorites-count', this.getFavoriteSnippets().length);
    setCount('work-count', this.snippets.filter((s) => s.folder === 'work').length);
    setCount('personal-count', this.snippets.filter((s) => s.folder === 'personal').length);
    setCount('templates-count', this.snippets.filter((s) => s.folder === 'templates').length);
    setCount('imported-count', this.snippets.filter((s) => s.folder === 'imported').length);
    setCount('trash-count', this.trashedSnippets.length);
    setCount('total-snippets', this.snippets.length);
  }

  updateStatsDisplay(stats) {
    document.getElementById('total-snippets').textContent = String(stats.totalSnippets || 0);
    document.getElementById('total-usage').textContent = String(stats.totalUsage || 0);
    const secs = Number(stats.timesSaved || 0);
    document.getElementById('time-saved').textContent =
      secs >= 60 ? `${Math.round(secs / 60)} min` : `${secs} sec`;
  }

  handleSearch() {
    this.applyCurrentFilters();
    this.renderSnippets();
  }

  handleFolderClick(event) {
    const folderEl = event.target.closest?.('.folder-item');
    if (!folderEl) return;
    document.querySelectorAll('.folder-item').forEach((item) => item.classList.remove('active'));
    folderEl.classList.add('active');
    this.currentTag = null;
    this.filterByFolder(folderEl.dataset.folder || 'all');
    this.renderTags();
  }

  filterByFolder(folder) {
    this.currentFolder = folder;
    this.selectedIds.clear();
    this.applyCurrentFilters();
    this.renderSnippets();
  }

  filterByTag(tag) {
    this.currentTag = tag;
    this.applyCurrentFilters();
    this.renderTags();
    this.renderSnippets();
  }

  getRecentSnippets() {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return this.snippets
      .filter((s) => s.lastUsed && new Date(s.lastUsed).getTime() > oneWeekAgo)
      .sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed));
  }

  getFavoriteSnippets() {
    return this.snippets
      .filter((s) => Boolean(s.favorite))
      .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
  }

  truncateContent(content) {
    if (content.length <= 160) return content;
    return content.substring(0, 160) + '...';
  }

  setFolderSelectValue(folder) {
    const select = document.getElementById('snippet-folder');
    if (!select) return;
    const target = folder || 'default';
    const hasOption = Array.from(select.options).some((opt) => opt.value === target);
    if (!hasOption) {
      const opt = document.createElement('option');
      opt.value = target;
      opt.textContent = target;
      select.appendChild(opt);
    }
    select.value = target;
  }

  updateContentMetrics() {
    const metricsEl = document.getElementById('content-metrics');
    const contentEl = document.getElementById('snippet-content');
    if (!metricsEl || !contentEl) return;
    const val = contentEl.value || '';
    const lines = val ? val.split(/\r?\n/).length : 1;
    metricsEl.textContent = `${val.length} chars · ${lines} ${lines === 1 ? 'line' : 'lines'}`;
  }

  showCreateModal() {
    this.editingId = null;
    this.isSavingSnippet = false;
    document.getElementById('modal-title').textContent = 'Create New Snippet';
    document.getElementById('snippet-form').reset();
    this.setFolderSelectValue('default');
    const sc = document.getElementById('snippet-shortcut');
    sc.classList.remove('field-error');
    this.removeFieldErrorMsg(sc);
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Snippet';
    }
    document.getElementById('snippet-modal').classList.remove('hidden');
    this.updateContentMetrics();
    this.validatePlaceholdersLive();
    const panel = document.getElementById('preview-panel');
    if (panel) {
      panel.classList.add('hidden');
      panel.textContent = '';
    }
    sc.focus();
  }

  hideModal() {
    this.editingId = null;
    this.isSavingSnippet = false;
    const sc = document.getElementById('snippet-shortcut');
    if (sc) {
      sc.classList.remove('field-error');
      this.removeFieldErrorMsg(sc);
    }
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Snippet';
    }
    document.getElementById('snippet-modal').classList.add('hidden');
    document.getElementById('var-autocomplete')?.classList.add('hidden');
  }

  async handleSubmit(event) {
    event.preventDefault();
    if (this.isSavingSnippet) return;

    const snippet = {
      shortcut: document.getElementById('snippet-shortcut').value.trim(),
      content: document.getElementById('snippet-content').value.trim(),
      description: document.getElementById('snippet-description').value.trim(),
      tags: document
        .getElementById('snippet-tags')
        .value.split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      folder: document.getElementById('snippet-folder').value || 'default',
    };

    if (!snippet.shortcut || !snippet.content) {
      this.showToast('Shortcut and content are required', 'error');
      return;
    }

    this.isSavingSnippet = true;
    const saveBtn = document.getElementById('save-btn');
    const originalSaveText = saveBtn?.textContent;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }

    const shortcutInput = document.getElementById('snippet-shortcut');
    shortcutInput.classList.remove('field-error');
    this.removeFieldErrorMsg(shortcutInput);

    try {
      if (!chrome?.runtime?.sendMessage) {
        throw new Error('Extension runtime is not available.');
      }

      const response = this.editingId
        ? await chrome.runtime.sendMessage({
            type: 'UPDATE_SNIPPET',
            payload: { id: this.editingId, updates: snippet },
          })
        : await chrome.runtime.sendMessage({
            type: 'CREATE_SNIPPET',
            payload: snippet,
          });

      if (!response) {
        throw new Error('No response from background service. Try reloading the extension.');
      }

      if (response.success) {
        const wasEditing = Boolean(this.editingId);
        this.hideModal();
        this.showToast(
          wasEditing ? 'Snippet updated!' : 'Snippet created successfully!',
          'success'
        );
        await this.loadSnippets({ silent: true });
        await this.loadStats();
        this.renderSnippets();
        this.renderTags();
        this.updateCounts();
      } else if (response.code === 'DUPLICATE_SHORTCUT') {
        shortcutInput.classList.add('field-error');
        this.addFieldErrorMsg(shortcutInput, 'Shortcut already exists');
        this.showToast('Duplicate shortcut', 'error');
      } else {
        throw new Error(response.error || 'Failed to save snippet');
      }
    } catch (error) {
      console.error('Failed to save snippet:', error);
      if (!shortcutInput.classList.contains('field-error')) {
        this.showToast(error.message || 'Failed to save snippet', 'error');
      }
    } finally {
      this.isSavingSnippet = false;
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = originalSaveText || 'Save Snippet';
      }
    }
  }

  async toggleFavorite(id) {
    const snippet = this.snippets.find((s) => s.id === id);
    if (!snippet) return;

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_SNIPPET',
        payload: { id, updates: { favorite: !snippet.favorite } },
      });
      if (response?.success) {
        await this.loadSnippets();
        this.renderSnippets();
        this.updateCounts();
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  }

  async editSnippet(id) {
    let snippet = this.snippets.find((s) => s.id === id);
    if (!snippet) {
      await this.loadSnippets({ silent: true });
      snippet = this.snippets.find((s) => s.id === id);
    }
    if (!snippet) return;

    this.isSavingSnippet = false;
    this.editingId = id;

    const sc = document.getElementById('snippet-shortcut');
    sc.classList.remove('field-error');
    this.removeFieldErrorMsg(sc);
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Snippet';
    }

    document.getElementById('modal-title').textContent = 'Edit Snippet';
    sc.value = snippet.shortcut;
    document.getElementById('snippet-content').value = snippet.content;
    document.getElementById('snippet-description').value = snippet.description || '';
    document.getElementById('snippet-tags').value = (snippet.tags || []).join(', ');
    this.setFolderSelectValue(snippet.folder || 'default');

    document.getElementById('snippet-modal').classList.remove('hidden');
    this.updateContentMetrics();
    this.validatePlaceholdersLive();
    sc.focus();

    const panel = document.getElementById('preview-panel');
    if (panel && !panel.classList.contains('hidden')) {
      try {
        const raw = document.getElementById('snippet-content')?.value || '';
        const res = await chrome.runtime.sendMessage({
          type: 'RESOLVE_CONTENT',
          payload: { content: raw },
        });
        panel.textContent = res?.success ? res.data.text : raw;
      } catch {}
    } else if (panel) {
      panel.textContent = '';
    }
  }

  renderVariableList(filter = '') {
    const listEl = document.getElementById('variable-list');
    if (!listEl) return;
    const norm = filter.toLowerCase();
    const vars = this.variables
      .filter(
        (v) =>
          !norm ||
          v.name.toLowerCase().includes(norm) ||
          String(v.value || '').toLowerCase().includes(norm)
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    if (vars.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'var-empty-inline';
      empty.textContent = 'No variables';
      listEl.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    vars.forEach((v) => {
      const name = String(v.name ?? '');
      const row = document.createElement('div');
      row.className = 'variable-item';
      row.setAttribute('data-name', name);

      const label = document.createElement('span');
      label.className = 'var-label';
      label.title = String(v.value ?? '');
      label.textContent = name;

      const actions = document.createElement('div');
      actions.className = 'var-item-actions';

      const insertBtn = document.createElement('button');
      insertBtn.type = 'button';
      insertBtn.className = 'var-insert';
      insertBtn.setAttribute('data-name', name);
      insertBtn.title = 'Insert';
      insertBtn.textContent = '➕';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'var-delete';
      delBtn.setAttribute('data-name', name);
      delBtn.title = 'Delete';
      delBtn.textContent = '✕';

      actions.append(insertBtn, delBtn);
      row.append(label, actions);
      fragment.appendChild(row);
    });
    listEl.replaceChildren(fragment);
  }

  async duplicateSnippet(id) {
    const snippet = this.snippets.find((s) => s.id === id);
    if (!snippet) return;

    const base = snippet.shortcut + '_copy';
    let attempt = base;
    let counter = 1;
    const lowerExisting = new Set(this.snippets.map((s) => s.shortcut.toLowerCase()));
    while (lowerExisting.has(attempt.toLowerCase())) {
      attempt = base + counter;
      counter++;
      if (counter > 1000) break;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CREATE_SNIPPET',
        payload: {
          shortcut: attempt,
          content: snippet.content,
          description: snippet.description,
          tags: snippet.tags,
          folder: snippet.folder,
          favorite: Boolean(snippet.favorite),
        },
      });

      if (response?.success) {
        this.showToast('Snippet duplicated successfully!', 'success');
        await this.loadSnippets();
        this.renderSnippets();
        this.updateCounts();
      } else {
        this.showToast('Failed to duplicate snippet', 'error');
      }
    } catch {
      this.showToast('Failed to duplicate snippet', 'error');
    }
  }

  async deleteSnippet(id) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'DELETE_SNIPPET',
        payload: { id },
      });

      if (response?.success) {
        this.selectedIds.delete(id);
        this.showUndoToast('Snippet moved to Trash', async () => {
          await this.restoreSnippet(id);
        });
        await this.loadSnippets({ silent: true });
        await this.loadStats();
        this.renderSnippets();
        this.renderTags();
        this.updateCounts();
      } else {
        this.showToast('Failed to move snippet to Trash', 'error');
      }
    } catch {
      this.showToast('Failed to move snippet to Trash', 'error');
    }
  }

  async restoreSnippet(id) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'RESTORE_SNIPPET',
        payload: { id },
      });
      if (response?.success) {
        this.selectedIds.delete(id);
        this.showToast('Snippet restored!', 'success');
        await this.loadSnippets({ silent: true });
        await this.loadStats();
        this.renderSnippets();
        this.renderTags();
        this.updateCounts();
      }
    } catch {
      this.showToast('Failed to restore snippet', 'error');
    }
  }

  async permanentlyDeleteSnippet(id) {
    if (!confirm('Permanently delete this snippet? This cannot be undone.')) return;
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'PERMANENT_DELETE_SNIPPET',
        payload: { id },
      });
      if (response?.success) {
        this.selectedIds.delete(id);
        this.showToast('Snippet deleted permanently', 'success');
        await this.loadSnippets({ silent: true });
        this.renderSnippets();
        this.updateCounts();
      }
    } catch {
      this.showToast('Failed to delete snippet', 'error');
    }
  }

  async emptyTrash() {
    if (this.trashedSnippets.length === 0) return;
    if (!confirm(`Permanently delete all ${this.trashedSnippets.length} trashed snippet(s)?`)) return;
    try {
      const response = await chrome.runtime.sendMessage({ type: 'EMPTY_TRASH' });
      if (response?.success) {
        this.selectedIds.clear();
        this.showToast('Trash emptied', 'success');
        await this.loadSnippets({ silent: true });
        this.renderSnippets();
        this.updateCounts();
      }
    } catch {
      this.showToast('Failed to empty Trash', 'error');
    }
  }

  async bulkMoveFolder() {
    const ids = Array.from(this.selectedIds);
    const folder = document.getElementById('bulk-folder-select')?.value || 'default';
    if (!ids.length) return;
    const res = await chrome.runtime.sendMessage({
      type: 'BULK_UPDATE_SNIPPETS',
      payload: { ids, updates: { folder } },
    });
    if (res?.success) {
      this.showToast(`Moved ${res.data?.updated || ids.length} snippet(s)`, 'success');
      await this.loadSnippets({ silent: true });
      this.renderSnippets();
      this.updateCounts();
    }
  }

  async bulkAddTag() {
    const ids = Array.from(this.selectedIds);
    const tagInput = document.getElementById('bulk-tag-input');
    const tag = (tagInput?.value || '').trim();
    if (!ids.length || !tag) return;
    const res = await chrome.runtime.sendMessage({
      type: 'BULK_UPDATE_SNIPPETS',
      payload: { ids, updates: { addTags: [tag] } },
    });
    if (res?.success) {
      if (tagInput) tagInput.value = '';
      this.showToast(`Tagged ${res.data?.updated || ids.length} snippet(s)`, 'success');
      await this.loadSnippets({ silent: true });
      this.renderSnippets();
      this.renderTags();
    }
  }

  async bulkToggleFavorite() {
    const ids = Array.from(this.selectedIds);
    if (!ids.length) return;
    const selected = this.snippets.filter((s) => this.selectedIds.has(s.id));
    const allFav = selected.length > 0 && selected.every((s) => Boolean(s.favorite));
    const res = await chrome.runtime.sendMessage({
      type: 'BULK_UPDATE_SNIPPETS',
      payload: { ids, updates: { favorite: !allFav } },
    });
    if (res?.success) {
      this.showToast(allFav ? 'Removed from favorites' : 'Marked as favorite', 'success');
      await this.loadSnippets({ silent: true });
      this.renderSnippets();
      this.updateCounts();
    }
  }

  async bulkTrashSelected() {
    const ids = Array.from(this.selectedIds);
    if (!ids.length) return;
    const res = await chrome.runtime.sendMessage({
      type: 'BULK_DELETE_SNIPPETS',
      payload: { ids },
    });
    if (res?.success) {
      this.selectedIds.clear();
      this.showToast(`Moved ${res.data?.deleted || ids.length} snippet(s) to Trash`, 'success');
      await this.loadSnippets({ silent: true });
      await this.loadStats();
      this.renderSnippets();
      this.renderTags();
      this.updateCounts();
    }
  }

  async bulkRestoreSelected() {
    const ids = Array.from(this.selectedIds);
    if (!ids.length) return;
    const res = await chrome.runtime.sendMessage({
      type: 'BULK_RESTORE_SNIPPETS',
      payload: { ids },
    });
    if (res?.success) {
      this.selectedIds.clear();
      this.showToast(`Restored ${res.data?.restored || ids.length} snippet(s)`, 'success');
      await this.loadSnippets({ silent: true });
      this.renderSnippets();
      this.renderTags();
      this.updateCounts();
    }
  }

  async bulkPermDeleteSelected() {
    const ids = Array.from(this.selectedIds);
    if (!ids.length) return;
    if (!confirm(`Permanently delete ${ids.length} selected snippet(s)?`)) return;
    for (const id of ids) {
      await chrome.runtime.sendMessage({
        type: 'PERMANENT_DELETE_SNIPPET',
        payload: { id },
      });
    }
    this.selectedIds.clear();
    this.showToast('Deleted selected snippets permanently', 'success');
    await this.loadSnippets({ silent: true });
    this.renderSnippets();
    this.updateCounts();
  }

  showUndoToast(message, onUndo) {
    const toast = document.createElement('div');
    toast.className = 'toast success';
    const text = document.createElement('span');
    text.textContent = message;
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo-btn';
    undoBtn.textContent = 'Undo';
    undoBtn.addEventListener('click', () => {
      toast.remove();
      void onUndo();
    });
    toast.append(text, undoBtn);
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
  }

  async handleImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.csv,.yml,.yaml';

    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const list = parseImportedSnippets(file.name, text);
        if (!list.length) {
          this.showToast('No valid snippets found in file', 'error');
          return;
        }

        const response = await chrome.runtime.sendMessage({
          type: 'IMPORT_SNIPPETS',
          payload: list,
        });

        if (response?.success) {
          const imported = response.data?.imported || 0;
          const dup = response.data?.duplicates || 0;
          this.showToast(
            `Imported ${imported}${dup ? `, ${dup} duplicate(s) skipped` : ''}`,
            'success'
          );
          await this.loadSnippets();
          await this.loadStats();
          this.renderSnippets();
          this.renderTags();
          this.updateCounts();
        } else {
          this.showToast('Failed to import snippets', 'error');
        }
      } catch (err) {
        this.showToast(`Import failed: ${err.message}`, 'error');
      }
    };

    input.click();
  }

  async handleExport() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'EXPORT_SNIPPETS' });

      if (response?.success) {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], {
          type: 'application/json',
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `textforge-snippets-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        chrome.runtime.sendMessage({ type: 'RECORD_BACKUP' }).catch(() => {});

        this.showToast('Snippets exported as JSON!', 'success');
      } else {
        this.showToast('Failed to export snippets', 'error');
      }
    } catch {
      this.showToast('Failed to export snippets', 'error');
    }
  }

  async handleExportCsv() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'EXPORT_SNIPPETS' });
      if (response?.success) {
        const csv = serializeSnippetsToCsv(response.data || []);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `textforge-snippets-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('Snippets exported as CSV!', 'success');
      }
    } catch {
      this.showToast('Failed to export CSV', 'error');
    }
  }

  async handleExportYaml() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'EXPORT_SNIPPETS' });
      if (response?.success) {
        const yaml = serializeSnippetsToEspansoYaml(response.data || []);
        const blob = new Blob([yaml], { type: 'text/yaml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `textforge-espanso-${new Date().toISOString().split('T')[0]}.yml`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('Snippets exported as Espanso YAML!', 'success');
      }
    } catch {
      this.showToast('Failed to export YAML', 'error');
    }
  }

  async handlePreview() {
    const panel = document.getElementById('preview-panel');
    const textarea = document.getElementById('snippet-content');
    if (!panel || !textarea) return;
    const raw = textarea.value;
    panel.classList.remove('hidden');
    panel.textContent = 'Resolving...';
    try {
      const clipboard = hasClipboardPlaceholder(raw) ? await readClipboardTextSafe() : '';
      const res = await chrome.runtime.sendMessage({
        type: 'RESOLVE_CONTENT',
        payload: { content: raw, clipboard },
      });
      panel.textContent = res?.success ? res.data.text : raw;
    } catch {
      panel.textContent = raw;
    }
  }

  openSettings() {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  }

  showLoading() {
    document.getElementById('loading')?.classList.remove('hidden');
  }

  hideLoading() {
    document.getElementById('loading')?.classList.add('hidden');
  }

  showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  addFieldErrorMsg(input, text) {
    if (!input || !input.parentNode) return;
    if (input.parentNode.querySelector('.field-error-msg')) return;
    const wrap = document.createElement('div');
    wrap.className = 'field-error-msg';
    wrap.textContent = text;
    input.parentNode.appendChild(wrap);
  }

  removeFieldErrorMsg(input) {
    if (!input || !input.parentNode) return;
    const el = input.parentNode.querySelector('.field-error-msg');
    if (el) el.remove();
  }

  validatePlaceholdersLive() {
    const contentInput = document.getElementById('snippet-content');
    if (!contentInput) return;
    const val = contentInput.value;
    const invalids = [];
    const tokenPattern = /{{[^{}]+}}/g;
    let match;
    while ((match = tokenPattern.exec(val)) !== null) {
      const inner = match[0].slice(2, -2).trim();
      if (isValidPlaceholderToken(inner)) continue;
      invalids.push({ token: match[0], index: match.index });
    }
    if (invalids.length) {
      contentInput.classList.add('placeholder-error');
    } else {
      contentInput.classList.remove('placeholder-error');
    }
  }
}

let manager;
document.addEventListener('DOMContentLoaded', () => {
  manager = new SnippetManager();
  let suppressSnippetSubmit = false;

  const textarea = document.getElementById('snippet-content');
  const acBox = document.getElementById('var-autocomplete');

  function hideAC() {
    acBox?.classList.add('hidden');
  }

  function showAC(items) {
    if (!acBox) return;
    if (!items.length) {
      hideAC();
      return;
    }
    acBox.replaceChildren();
    items.forEach((name) => {
      const item = document.createElement('div');
      item.className = 'ac-item';
      item.setAttribute('data-name', name);
      item.textContent = name;
      acBox.appendChild(item);
    });
    acBox.classList.remove('hidden');
  }

  if (acBox) {
    acBox.addEventListener('mousedown', (e) => {
      const item = e.target?.closest?.('.ac-item');
      if (!item || !textarea) return;
      e.preventDefault();
      const name = item.getAttribute('data-name');
      const start = textarea.selectionStart || 0;
      const before = textarea.value.slice(0, start);
      const match = /{{var:[^{}]*$/.exec(before);
      if (match) {
        const newBefore = before.slice(0, match.index) + '{{var:' + name + '}}';
        const after = textarea.value.slice(start);
        textarea.value = newBefore + after;
        const caret = newBefore.length;
        textarea.setSelectionRange(caret, caret);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        hideAC();
      }
    });
  }

  if (textarea) {
    textarea.addEventListener('input', () => {
      manager.updateContentMetrics();
      const pos = textarea.selectionStart || 0;
      const before = textarea.value.slice(0, pos);
      const triggerMatch = /{{var:([^{}]*)$/.exec(before);
      if (!triggerMatch) {
        hideAC();
        return;
      }
      const typed = triggerMatch[1].toLowerCase();
      const vars = (manager.variables || [])
        .map((v) => v.name)
        .filter((n) => n.toLowerCase().includes(typed))
        .slice(0, 25);
      showAC(vars);
    });
    textarea.addEventListener('keydown', (e) => {
      if (acBox && !acBox.classList.contains('hidden') && e.key === 'Escape') hideAC();
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('snippet-form')?.requestSubmit();
      }
    });
    textarea.addEventListener('blur', () => setTimeout(hideAC, 150));
  }

  document.addEventListener('click', (e) => {
    if (e.target.classList?.contains('ph-btn')) {
      if (e.target.id === 'save-var-btn') return;
      if (!textarea) return;

      if (e.target.classList.contains('ph-guide-toggle')) {
        document.getElementById('placeholder-guide')?.classList.toggle('hidden');
        return;
      }
      if (e.target.classList.contains('ph-var')) {
        const picker = document.getElementById('variable-picker');
        if (picker) {
          const opening = picker.classList.contains('hidden');
          document.getElementById('placeholder-guide')?.classList.remove('hidden');
          picker.classList.toggle('hidden', !opening);
          manager.loadVariables();
        }
        return;
      }
      if (e.target.classList.contains('ph-format')) {
        const token = e.target.getAttribute('data-ph');
        if (token) insertAtCursor(textarea, token);
        return;
      }
      if (e.target.classList.contains('ph-config')) {
        const path = prompt('Config path (e.g., modules.textExpansion.triggerMode):');
        if (path) insertAtCursor(textarea, `{{config:${path}}}`);
        return;
      }

      const token = e.target.getAttribute('data-ph');
      if (token) insertAtCursor(textarea, token);
      if (
        e.target.matches?.(
          '[data-ph="{{date}}"], [data-ph="{{time}}"], [data-ph="{{datetime}}"]'
        )
      ) {
        const hint = document.getElementById('placeholder-hint');
        if (hint) {
          hint.classList.remove('hidden');
          if (token === '{{date}}') {
            hint.textContent = 'Default {{date}} => YYYY-MM-DD. Offset: {{date:+7d}} or {{date:-2w:DD/MM/YYYY}}';
          } else if (token === '{{time}}') {
            hint.textContent = 'Default {{time}} => HH:mm. Custom: {{time:HH:mm:ss}}';
          } else if (token === '{{datetime}}') {
            hint.textContent = 'Default {{datetime}} => ISO. Custom: {{datetime:YYYY-MM-DD HH:mm}}';
          }
        }
      }
    }

    if (e.target.classList?.contains('var-insert')) {
      const name = e.target.getAttribute('data-name');
      if (textarea) insertAtCursor(textarea, `{{var:${name}}}`);
    }

    if (e.target.classList?.contains('var-delete')) {
      const name = e.target.getAttribute('data-name');
      if (confirm(`Delete variable ${name}?`)) {
        chrome.runtime
          .sendMessage({ type: 'DELETE_VARIABLE', payload: { name } })
          .then(() => {
            manager.loadVariables();
            manager.showToast('Variable deleted', 'success');
          });
      }
    }
  });

  const tabSnippets = document.getElementById('tab-snippets');
  const tabVariables = document.getElementById('tab-variables');
  const variablesPanel = document.getElementById('variables-panel');
  const snippetGrid = document.getElementById('snippet-grid');
  if (tabSnippets && tabVariables && variablesPanel) {
    const switchTab = (tab) => {
      if (tab === 'snippets') {
        tabSnippets.classList.add('active');
        tabSnippets.setAttribute('aria-selected', 'true');
        tabVariables.classList.remove('active');
        tabVariables.setAttribute('aria-selected', 'false');
        variablesPanel.classList.add('hidden');
        manager.renderSnippets();
      } else {
        tabVariables.classList.add('active');
        tabVariables.setAttribute('aria-selected', 'true');
        tabSnippets.classList.remove('active');
        tabSnippets.setAttribute('aria-selected', 'false');
        snippetGrid.classList.add('hidden');
        document.getElementById('empty-state').classList.add('hidden');
        variablesPanel.classList.remove('hidden');
        loadAllVariables().then(() => renderVariablesTable());
      }
    };
    tabSnippets.addEventListener('click', () => switchTab('snippets'));
    tabVariables.addEventListener('click', () => switchTab('variables'));
  }

  const variablesTbody = document.getElementById('variables-tbody');
  const variablesEmpty = document.getElementById('variables-empty');
  const variablesSearch = document.getElementById('variables-search');
  const addVarRowBtn = document.getElementById('add-var-row-btn');
  const variablesImportBtn = document.getElementById('variables-import-btn');
  const variablesExportBtn = document.getElementById('variables-export-btn');
  let variablesCache = [];

  async function loadAllVariables() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_VARIABLES' });
      variablesCache = Array.isArray(res?.data) ? res.data : [];
    } catch {
      variablesCache = [];
    }
  }

  function filteredVariables() {
    const q = (variablesSearch?.value || '').trim().toLowerCase();
    if (!q) return variablesCache;
    return variablesCache.filter(
      (v) => v.name.toLowerCase().includes(q) || (v.value || '').toLowerCase().includes(q)
    );
  }

  function renderVariablesTable() {
    if (!variablesTbody) return;
    const vars = filteredVariables();
    variablesTbody.replaceChildren();
    variablesEmpty?.classList.toggle('hidden', vars.length > 0);

    vars.forEach((variable) => {
      const tr = document.createElement('tr');
      const nameTd = document.createElement('td');
      const valueTd = document.createElement('td');
      const actionsTd = document.createElement('td');
      actionsTd.className = 'var-actions';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'var-name';
      nameSpan.textContent = variable.name;
      nameSpan.title = variable.name;
      nameTd.appendChild(nameSpan);

      const valueSpan = document.createElement('span');
      valueSpan.className = 'var-value';
      valueSpan.textContent = variable.value;
      valueSpan.title = variable.value;
      valueTd.appendChild(valueSpan);

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-small edit-var';
      editBtn.dataset.name = variable.name;
      editBtn.title = 'Edit';
      editBtn.textContent = '✏️';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-small delete-var';
      delBtn.dataset.name = variable.name;
      delBtn.title = 'Delete';
      delBtn.textContent = '🗑️';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-small insert-token';
      copyBtn.dataset.name = variable.name;
      copyBtn.title = 'Copy token';
      copyBtn.textContent = '⧉';

      actionsTd.append(editBtn, delBtn, copyBtn);
      tr.append(nameTd, valueTd, actionsTd);
      variablesTbody.appendChild(tr);
    });
  }

  if (variablesSearch) {
    variablesSearch.addEventListener('input', () => renderVariablesTable());
  }

  function createInlineEdit(tr, variable) {
    tr.replaceChildren();
    const nameTd = document.createElement('td');
    const valueTd = document.createElement('td');
    const actionsTd = document.createElement('td');
    actionsTd.className = 'var-actions';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = variable?.name || '';
    nameInput.placeholder = 'name';
    nameInput.className = 'var-inline-input';

    const valueInput = document.createElement('input');
    valueInput.type = 'text';
    valueInput.value = variable?.value || '';
    valueInput.placeholder = 'value';
    valueInput.className = 'var-inline-input';

    nameTd.appendChild(nameInput);
    valueTd.appendChild(valueInput);

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = '💾';
    saveBtn.className = 'btn btn-small';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = '✖';
    cancelBtn.className = 'btn btn-small';

    actionsTd.append(saveBtn, cancelBtn);
    tr.append(nameTd, valueTd, actionsTd);

    saveBtn.addEventListener('click', async () => {
      const newName = nameInput.value.trim();
      const newValue = valueInput.value;
      if (!newName) {
        nameInput.focus();
        return;
      }
      if (newName !== variable?.name && variablesCache.some((v) => v.name === newName)) {
        nameInput.classList.add('error');
        if (!nameInput.nextSibling) {
          const dup = document.createElement('div');
          dup.className = 'inline-error';
          dup.textContent = 'Duplicate variable name';
          nameTd.appendChild(dup);
        }
        return;
      }
      try {
        await chrome.runtime.sendMessage({
          type: 'UPSERT_VARIABLE',
          payload: { name: newName, value: newValue },
        });
        await loadAllVariables();
        renderVariablesTable();
        manager.loadVariables();
        manager.showToast(variable ? 'Variable updated' : 'Variable created', 'success');
      } catch (e) {
        console.error('Save variable failed', e);
      }
    });

    cancelBtn.addEventListener('click', () => renderVariablesTable());
  }

  if (addVarRowBtn) {
    addVarRowBtn.addEventListener('click', () => {
      if (!variablesTbody) return;
      const tr = document.createElement('tr');
      variablesTbody.prepend(tr);
      createInlineEdit(tr, null);
    });
  }

  if (variablesTbody) {
    variablesTbody.addEventListener('click', async (e) => {
      const target = e.target.closest('button');
      if (!target) return;
      const name = target.getAttribute('data-name');
      if (target.classList.contains('edit-var')) {
        const tr = target.closest('tr');
        const variable = variablesCache.find((v) => v.name === name);
        if (variable) createInlineEdit(tr, variable);
      } else if (target.classList.contains('delete-var')) {
        if (!confirm(`Delete variable ${name}?`)) return;
        try {
          await chrome.runtime.sendMessage({
            type: 'DELETE_VARIABLE',
            payload: { name },
          });
          await loadAllVariables();
          renderVariablesTable();
          manager.loadVariables();
          manager.showToast('Variable deleted', 'success');
        } catch (err) {
          console.error('Delete variable failed', err);
        }
      } else if (target.classList.contains('insert-token')) {
        const token = `{{var:${name}}}`;
        navigator.clipboard.writeText(token).catch(() => {});
        target.textContent = '✔';
        setTimeout(() => {
          target.textContent = '⧉';
        }, 1200);
        manager.showToast('Token copied', 'info');
      }
    });
  }

  async function importVariablesFromFile(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Invalid JSON format');
      for (const v of parsed) {
        if (v && typeof v.name === 'string') {
          await chrome.runtime.sendMessage({
            type: 'UPSERT_VARIABLE',
            payload: { name: v.name, value: String(v.value ?? '') },
          });
        }
      }
      await loadAllVariables();
      renderVariablesTable();
      manager.loadVariables();
      manager.showToast('Variables imported', 'success');
    } catch (err) {
      manager.showToast('Import failed: ' + err.message, 'error');
    }
  }

  if (variablesImportBtn) {
    variablesImportBtn.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = () => {
        if (input.files?.[0]) importVariablesFromFile(input.files[0]);
      };
      input.click();
    });
  }

  if (variablesExportBtn) {
    variablesExportBtn.addEventListener('click', async () => {
      try {
        await loadAllVariables();
        const blob = new Blob([JSON.stringify(variablesCache, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'textforge-variables.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (e) {
        console.error('Export variables failed', e);
      }
    });
  }

  loadAllVariables().then(() => renderVariablesTable());

  const search = document.getElementById('variable-search');
  if (search) {
    search.addEventListener('input', (e) => manager.renderVariableList(e.target.value));
  }

  const saveBtn = document.getElementById('save-var-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const nameInput = document.getElementById('new-var-name');
      const valueInput = document.getElementById('new-var-value');
      const name = nameInput.value.trim();
      if (!name) {
        manager.showToast('Variable name required', 'error');
        return;
      }
      const value = valueInput.value;
      try {
        suppressSnippetSubmit = true;
        await chrome.runtime.sendMessage({
          type: 'UPSERT_VARIABLE',
          payload: { name, value },
        });
        nameInput.value = '';
        valueInput.value = '';
        manager.loadVariables();
        manager.showToast('Variable saved', 'success');
        setTimeout(() => {
          try {
            nameInput.focus();
          } catch {}
        }, 30);
      } catch {
        manager.showToast('Failed to save variable', 'error');
      } finally {
        setTimeout(() => {
          suppressSnippetSubmit = false;
        }, 60);
      }
    });
  }

  function insertAtCursor(el, text) {
    el.focus();
    if (typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = el.value.substring(0, start) + text + el.value.substring(end);
      const pos = start + text.length;
      el.selectionStart = el.selectionEnd = pos;
    } else {
      el.value += text;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const contentInput = document.getElementById('snippet-content');
  const previewPanel = document.getElementById('preview-panel');
  const previewBtn = document.getElementById('preview-btn');

  let previewTimer;
  function scheduleLivePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => runLivePreview(false), 350);
  }

  async function runLivePreview(force = false) {
    if (!contentInput || !previewPanel) return;
    if (previewPanel.classList.contains('hidden') && !force) return;
    const raw = contentInput.value;
    previewPanel.textContent = 'Resolving...';
    try {
      const clipboard = hasClipboardPlaceholder(raw) ? await readClipboardTextSafe() : '';
      const res = await chrome.runtime.sendMessage({
        type: 'RESOLVE_CONTENT',
        payload: { content: raw, clipboard },
      });
      previewPanel.textContent = res?.success ? res.data.text : raw;
    } catch {
      previewPanel.textContent = raw;
    }
  }

  if (contentInput) {
    contentInput.addEventListener('input', () => {
      manager.validatePlaceholdersLive();
      scheduleLivePreview();
    });
  }

  if (previewBtn) {
    previewBtn.addEventListener('click', () => {
      if (!previewPanel) return;
      previewPanel.classList.remove('hidden');
      manager.validatePlaceholdersLive();
      runLivePreview(true);
    });
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'SNIPPETS_UPDATED') {
      manager.loadSnippets({ silent: true }).then(() => {
        manager.loadStats();
        manager.renderSnippets();
        manager.renderTags();
        manager.updateCounts();
      });
    } else if (msg?.type === 'VARIABLES_UPDATED') {
      manager.loadVariables();
      if (variablesPanel && !variablesPanel.classList.contains('hidden')) {
        loadAllVariables().then(() => renderVariablesTable());
      }
    } else if (msg?.type === 'MANAGER_OPEN_ACTION') {
      const params = msg.payload || {};
      if (params.edit) {
        manager.editSnippet(params.edit).then(() => sendResponse?.({ success: true }));
        return true;
      }
      if (params.create === '1') {
        manager.showCreateModal();
        sendResponse?.({ success: true });
        return;
      }
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        if (typeof params.q === 'string') {
          searchInput.value = params.q;
          manager.handleSearch();
        }
        if (params.search === '1') searchInput.focus();
      }
      sendResponse?.({ success: true });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.target?.classList?.contains('var-input') && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      suppressSnippetSubmit = true;
      document.getElementById('save-var-btn')?.click();
    }
  });

  const snippetForm = document.getElementById('snippet-form');
  if (snippetForm) {
    snippetForm.addEventListener(
      'submit',
      (ev) => {
        if (suppressSnippetSubmit) {
          ev.preventDefault();
          ev.stopPropagation();
          suppressSnippetSubmit = false;
        }
      },
      true
    );
  }
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key === 'N') {
    e.preventDefault();
    manager.showCreateModal();
  }
  if (e.key === 'Escape') {
    manager.hideModal();
  }
});
