// Manager JavaScript

class SnippetManager {
  constructor() {
    this.snippets = [];
    this.filteredSnippets = [];
    this.currentFolder = 'all';
    this.currentTag = null;
    this.variables = [];
    this.editingId = null;
    this.isSavingSnippet = false;
    this.pendingEditId = null;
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
      if (!shouldFocus && !query) return;

      const searchInput = document.getElementById('search-input');
      if (!searchInput) return;
      if (query) {
        searchInput.value = query;
        // reuse existing filtering logic
        this.handleSearch({ target: searchInput });
      }
      if (shouldFocus) searchInput.focus();
    } catch {}
  }

  setupEventListeners() {
    // Search
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', this.handleSearch.bind(this));

    // Buttons
    document.getElementById('new-snippet-btn').addEventListener('click', this.showCreateModal.bind(this));
    document.getElementById('create-first-snippet').addEventListener('click', this.showCreateModal.bind(this));
    document.getElementById('import-btn').addEventListener('click', this.handleImport.bind(this));
    document.getElementById('export-btn').addEventListener('click', this.handleExport.bind(this));
  document.getElementById('var-import-btn').addEventListener('click', this.handleVarImport.bind(this));
  document.getElementById('var-export-btn').addEventListener('click', this.handleVarExport.bind(this));
    document.getElementById('sync-btn').addEventListener('click', this.handleSync.bind(this));
    document.getElementById('settings-btn').addEventListener('click', this.openSettings.bind(this));

    // Modal
    document.getElementById('modal-close').addEventListener('click', this.hideModal.bind(this));
    document.getElementById('cancel-btn').addEventListener('click', this.hideModal.bind(this));
  document.getElementById('snippet-form').addEventListener('submit', this.handleSubmit.bind(this));
  document.getElementById('preview-btn').addEventListener('click', this.handlePreview.bind(this));

    // Folder navigation
    document.addEventListener('click', this.handleFolderClick.bind(this));
    
    // Action buttons event delegation
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('edit-btn')) {
        const snippetId = e.target.getAttribute('data-id');
        this.editSnippet(snippetId);
      } else if (e.target.classList.contains('duplicate-btn')) {
        const snippetId = e.target.getAttribute('data-id');
        this.duplicateSnippet(snippetId);
      } else if (e.target.classList.contains('delete-btn')) {
        const snippetId = e.target.getAttribute('data-id');
        this.deleteSnippet(snippetId);
      }
    });
    document.getElementById('snippet-modal').addEventListener('click', (e) => {
      if (e.target.id === 'snippet-modal') {
        this.hideModal();
      }
    });
  }

  async loadSnippets() {
    try {
      this.showLoading();
      const response = await chrome.runtime.sendMessage({
        type: 'GET_SNIPPETS'
      });
      
      if (response && response.success) {
        this.snippets = response.data || [];
        this.filteredSnippets = [...this.snippets];
      } else {
        console.error('Failed to load snippets:', response?.error || 'No response');
        this.snippets = [];
        this.filteredSnippets = [];
      }
    } catch (error) {
      console.error('Failed to load snippets:', error);
      this.showToast('Failed to load snippets', 'error');
    } finally {
      this.hideLoading();
    }
  }

  async loadStats() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_STATS'
      });
      
      if (response && response.success) {
        this.updateStatsDisplay(response.data);
      } else {
        console.error('Failed to load stats:', response?.error || 'No response');
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  async loadVariables() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_VARIABLES' });
      if (res?.success) this.variables = res.data || []; else this.variables = [];
      this.renderVariableList();
    } catch { this.variables = []; }
  }

  renderSnippets() {
    const grid = document.getElementById('snippet-grid');
    const emptyState = document.getElementById('empty-state');

    if (this.filteredSnippets.length === 0) {
      grid.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    grid.style.display = 'grid';
    emptyState.style.display = 'none';

    grid.innerHTML = this.filteredSnippets.map(snippet => `
      <div class="snippet-card" data-id="${snippet.id}">
        <div class="snippet-header">
          <div class="snippet-shortcut">${snippet.shortcut}</div>
          <div class="snippet-actions">
            <button class="action-btn edit-btn" data-id="${snippet.id}" title="Edit">✏️</button>
            <button class="action-btn duplicate-btn" data-id="${snippet.id}" title="Duplicate">📋</button>
            <button class="action-btn delete-btn" data-id="${snippet.id}" title="Delete">🗑️</button>
          </div>
        </div>
        <div class="snippet-content">${this.truncateContent(snippet.content)}</div>
        <div class="snippet-footer">
          <div class="snippet-tags">
            ${(snippet.tags || []).map(tag => `<span class="snippet-tag">${tag}</span>`).join('')}
          </div>
          <div class="usage-count">${snippet.usageCount || 0} uses</div>
        </div>
      </div>
    `).join('');
  }

  renderTags() {
    const tagList = document.getElementById('tag-list');
    const allTags = [...new Set(this.snippets.flatMap(s => s.tags || []))];
    
    tagList.innerHTML = allTags.map(tag => `
      <span class="tag-item" data-tag="${tag}">${tag}</span>
    `).join('');

    // Add click listeners to tags
    tagList.addEventListener('click', (e) => {
      if (e.target.classList.contains('tag-item')) {
        this.filterByTag(e.target.dataset.tag);
      }
    });
  }

  updateCounts() {
    document.getElementById('all-count').textContent = this.snippets.length;
    document.getElementById('recent-count').textContent = this.getRecentSnippets().length;
    document.getElementById('favorites-count').textContent = this.getFavoriteSnippets().length;
    document.getElementById('total-snippets').textContent = this.snippets.length;
  }

  updateStatsDisplay(stats) {
    document.getElementById('total-snippets').textContent = stats.totalSnippets || 0;
    document.getElementById('total-usage').textContent = stats.totalUsage || 0;
    document.getElementById('time-saved').textContent = `${Math.round((stats.timesSaved || 0) / 60)} min`;
  }

  handleSearch(event) {
    const query = event.target.value.toLowerCase();
    
    if (!query) {
      this.filteredSnippets = [...this.snippets];
    } else {
      this.filteredSnippets = this.snippets.filter(snippet =>
        snippet.shortcut.toLowerCase().includes(query) ||
        snippet.content.toLowerCase().includes(query) ||
        (snippet.description && snippet.description.toLowerCase().includes(query)) ||
        (snippet.tags && snippet.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }
    
    this.renderSnippets();
  }

  handleFolderClick(event) {
    if (event.target.classList.contains('folder-item')) {
      // Remove active class from all folders
      document.querySelectorAll('.folder-item').forEach(item => {
        item.classList.remove('active');
      });
      
      // Add active class to clicked folder
      event.target.classList.add('active');
      
      const folder = event.target.dataset.folder;
      this.filterByFolder(folder);
    }
  }

  filterByFolder(folder) {
    this.currentFolder = folder;
    
    switch (folder) {
      case 'all':
        this.filteredSnippets = [...this.snippets];
        break;
      case 'recent':
        this.filteredSnippets = this.getRecentSnippets();
        break;
      case 'favorites':
        this.filteredSnippets = this.getFavoriteSnippets();
        break;
      default:
        this.filteredSnippets = this.snippets.filter(s => s.folder === folder);
    }
    
    this.renderSnippets();
  }

  filterByTag(tag) {
    this.currentTag = tag;
    this.filteredSnippets = this.snippets.filter(s => 
      s.tags && s.tags.includes(tag)
    );
    this.renderSnippets();
  }

  getRecentSnippets() {
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    return this.snippets
      .filter(s => s.lastUsed && new Date(s.lastUsed).getTime() > oneWeekAgo)
      .sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed));
  }

  getFavoriteSnippets() {
    return this.snippets
      .filter(s => s.favorite)
      .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
  }

  truncateContent(content) {
    if (content.length <= 100) return content;
    return content.substring(0, 100) + '...';
  }

  showCreateModal() {
    document.getElementById('modal-title').textContent = 'Create New Snippet';
    document.getElementById('snippet-form').reset();
    const sc = document.getElementById('snippet-shortcut');
    sc.classList.remove('field-error');
    this.removeFieldErrorMsg(sc);
    document.getElementById('snippet-modal').style.display = 'flex';
    this.validatePlaceholdersLive();
    // Reset preview panel content for a fresh snippet
    const panel = document.getElementById('preview-panel');
    if (panel) { panel.style.display='none'; panel.textContent=''; }
  }

  hideModal() {
    document.getElementById('snippet-modal').style.display = 'none';
  }

  async handleSubmit(event) {
    event.preventDefault();

    if (this.isSavingSnippet) return;
    this.isSavingSnippet = true;

    const saveBtn = document.getElementById('save-btn');
    const originalSaveText = saveBtn?.textContent;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }
    
    const formData = new FormData(event.target);
    const snippet = {
      shortcut: document.getElementById('snippet-shortcut').value.trim(),
      content: document.getElementById('snippet-content').value.trim(),
      description: document.getElementById('snippet-description').value.trim(),
      tags: document.getElementById('snippet-tags').value.split(',').map(t => t.trim()).filter(t => t),
      folder: document.getElementById('snippet-folder').value || undefined
    };

    if (!snippet.shortcut || !snippet.content) {
      this.showToast('Shortcut and content are required', 'error');
      return;
    }

  const shortcutInput = document.getElementById('snippet-shortcut');
  shortcutInput.classList.remove('field-error');
  this.removeFieldErrorMsg(shortcutInput);
    try {
      if (!chrome?.runtime?.sendMessage) {
        throw new Error('Extension runtime is not available. Please open this page from the extension (chrome-extension://...) and reload the extension.');
      }
      let response;
      if (this.editingId) {
        response = await chrome.runtime.sendMessage({
          type: 'UPDATE_SNIPPET',
          payload: { id: this.editingId, updates: snippet }
        });
      } else {
        response = await chrome.runtime.sendMessage({
          type: 'CREATE_SNIPPET',
          payload: snippet
        });
      }

      if (!response) {
        throw new Error('No response from background service. Try reloading the extension.');
      }

      if (response && response.success) {
        this.showToast(this.editingId ? 'Snippet updated!' : 'Snippet created successfully!', 'success');
        this.hideModal();
        this.editingId = null;
        await this.loadSnippets();
        this.renderSnippets();
        this.renderTags();
        this.updateCounts();
      } else if (response && response.code === 'DUPLICATE_SHORTCUT') {
  shortcutInput.classList.add('field-error');
  this.addFieldErrorMsg(shortcutInput, 'Shortcut already exists');
        this.showToast('Duplicate shortcut', 'error');
      } else {
        throw new Error(response?.error || 'Failed to save snippet');
      }
    } catch (error) {
      console.error('Failed to save snippet:', error);
      if (!shortcutInput.classList.contains('field-error')) this.showToast(error.message || 'Failed to save snippet', 'error');
    } finally {
      this.isSavingSnippet = false;
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = originalSaveText || 'Save Snippet';
      }
    }
  }

  async editSnippet(id) {
    const snippet = this.snippets.find(s => s.id === id);
    if (!snippet) return;

    document.getElementById('modal-title').textContent = 'Edit Snippet';
    document.getElementById('snippet-shortcut').value = snippet.shortcut;
    document.getElementById('snippet-content').value = snippet.content;
    document.getElementById('snippet-description').value = snippet.description || '';
    document.getElementById('snippet-tags').value = (snippet.tags || []).join(', ');
    document.getElementById('snippet-folder').value = snippet.folder || '';
    
    this.editingId = id;
    document.getElementById('snippet-modal').style.display = 'flex';
    this.validatePlaceholdersLive();
    const panel = document.getElementById('preview-panel');
    if (panel && panel.style.display !== 'none') {
      // Trigger a fresh live preview
      try {
        const scEl = document.getElementById('snippet-content');
        const raw = scEl && 'value' in scEl ? scEl.value : '';
        const res = await chrome.runtime.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: raw } });
        if (res?.success) panel.textContent = res.data.text; else panel.textContent = raw;
      } catch {}
    }
    // If panel hidden ensure it's cleared to avoid showing stale preview when later opened
    if (panel && panel.style.display==='none') panel.textContent='';
  }

  renderVariableList(filter = '') {
    const listEl = document.getElementById('variable-list');
    if (!listEl) return;
    const norm = filter.toLowerCase();
    const vars = this.variables
      .filter(v => !norm || v.name.toLowerCase().includes(norm) || v.value.toLowerCase().includes(norm))
      .sort((a,b)=> a.name.localeCompare(b.name));
    if (vars.length === 0) {
      listEl.innerHTML = '<div style="font-size:.6rem;opacity:.6;">No variables</div>';
      return;
    }
    listEl.innerHTML = vars.map(v => `
      <div class="variable-item" data-name="${v.name}">
        <span class="var-label" title="${v.value.replace(/"/g,'&quot;')}">${v.name}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="var-insert" data-name="${v.name}" title="Insert">➕</button>
          <button class="var-delete" data-name="${v.name}" title="Delete">✕</button>
        </div>
      </div>`).join('');
  }

  async duplicateSnippet(id) {
    const snippet = this.snippets.find(s => s.id === id);
    if (!snippet) return;

    // Generate unique shortcut
    let base = snippet.shortcut + '_copy';
    let attempt = base;
    let counter = 1;
    const lowerExisting = new Set(this.snippets.map(s=>s.shortcut.toLowerCase()));
    while (lowerExisting.has(attempt.toLowerCase())) {
      attempt = base + counter;
      counter++;
      if (counter > 1000) break; // safety
    }
    const duplicate = { ...snippet, shortcut: attempt, id: undefined };

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CREATE_SNIPPET',
        payload: duplicate
      });

      if (response && response.success) {
        this.showToast('Snippet duplicated successfully!', 'success');
        await this.loadSnippets();
        this.renderSnippets();
        this.updateCounts();
      } else {
        this.showToast('Failed to duplicate snippet', 'error');
      }
    } catch (error) {
      this.showToast('Failed to duplicate snippet', 'error');
    }
  }

  async deleteSnippet(id) {
    if (!confirm('Are you sure you want to delete this snippet?')) return;

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'DELETE_SNIPPET',
        payload: { id }
      });

      if (response && response.success) {
        this.showToast('Snippet deleted successfully!', 'success');
        await this.loadSnippets();
        this.renderSnippets();
        this.renderTags();
        this.updateCounts();
      } else {
        this.showToast('Failed to delete snippet', 'error');
      }
    } catch (error) {
      this.showToast('Failed to delete snippet', 'error');
    }
  }

  async handleSync() {
    const syncBtn = document.getElementById('sync-btn');
    const syncIcon = syncBtn.querySelector('.sync-icon');
    
    syncIcon.classList.add('spinning');
    syncBtn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SYNC_NOW'
      });

      if (response && response.success) {
        this.showToast('Sync completed successfully!', 'success');
        await this.loadSnippets();
        this.renderSnippets();
      } else {
        throw new Error(response?.error || 'Sync failed');
      }
    } catch (error) {
      console.error('Sync failed:', error);
      this.showToast('Sync failed: ' + error.message, 'error');
    } finally {
      syncIcon.classList.remove('spinning');
      syncBtn.disabled = false;
    }
  }

  async handleImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        const response = await chrome.runtime.sendMessage({
          type: 'IMPORT_SNIPPETS',
          payload: data
        });

        if (response && response.success) {
          const imported = response.data?.imported || 0;
          const dup = response.data?.duplicates || 0;
          this.showToast(`Imported ${imported}${dup?`, ${dup} duplicate(s) skipped`:''}`, 'success');
          await this.loadSnippets();
          this.renderSnippets();
          this.renderTags();
          this.updateCounts();
        } else {
          this.showToast('Failed to import snippets', 'error');
        }
      } catch (error) {
        this.showToast('Failed to import snippets', 'error');
      }
    };
    
    input.click();
  }

  async handleExport() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'EXPORT_SNIPPETS'
      });

      if (response && response.success) {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], {
          type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `textforge-snippets-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showToast('Snippets exported successfully!', 'success');
      } else {
        this.showToast('Failed to export snippets', 'error');
      }
    } catch (error) {
      this.showToast('Failed to export snippets', 'error');
    }
  }

  async handleVarExport() {
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_VARIABLES' });
      if (res?.success) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'textforge-variables.json'; a.click(); URL.revokeObjectURL(url);
        this.showToast('Variables exported', 'success');
      }
    } catch { this.showToast('Failed to export variables', 'error'); }
  }

  async handleVarImport() {
    const input = document.createElement('input'); input.type='file'; input.accept='.json';
    input.onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const txt = await f.text(); const data = JSON.parse(txt);
        if (Array.isArray(data)) {
          let imported = 0; let skipped = 0;
          for (const v of data) {
            if (v?.name != null) {
              try {
                await chrome.runtime.sendMessage({ type: 'UPSERT_VARIABLE', payload: { name: v.name, value: v.value || '' } });
                imported++;
              } catch {
                skipped++;
              }
            } else {
              skipped++;
            }
          }
          await this.loadVariables();
          this.showToast(`Variables imported: ${imported}${skipped?` | Skipped: ${skipped}`:''}`, imported? 'success':'error');
        } else this.showToast('Invalid variables file', 'error');
      } catch { this.showToast('Failed to import variables', 'error'); }
    };
    input.click();
  }

  async handlePreview() {
    const panel = document.getElementById('preview-panel');
    const textarea = document.getElementById('snippet-content');
    if (!panel || !textarea) return;
    const raw = textarea.value;
    panel.style.display = 'block';
    panel.textContent = 'Resolving...';
    try {
      const res = await chrome.runtime.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: raw } });
      panel.textContent = res?.success ? res.data.text : raw;
    } catch { panel.textContent = raw; }
  }

  formatDate(d, fmt){
    if(!fmt) return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    return this.formatPattern(d, fmt);
  }
  formatTime(d, fmt){
    if(!fmt) return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    return this.formatPattern(d, fmt);
  }
  formatDateTime(d, fmt){
    if(!fmt) return d.toISOString();
    return this.formatPattern(d, fmt);
  }
  formatPattern(d, fmt){
    const map={YYYY:String(d.getFullYear()),MM:String(d.getMonth()+1).padStart(2,'0'),DD:String(d.getDate()).padStart(2,'0'),HH:String(d.getHours()).padStart(2,'0'),mm:String(d.getMinutes()).padStart(2,'0'),ss:String(d.getSeconds()).padStart(2,'0')};
    return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g,t=>map[t]||t);
  }

  openSettings() {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  }

  showLoading() {
    document.getElementById('loading').style.display = 'flex';
  }

  hideLoading() {
    document.getElementById('loading').style.display = 'none';
  }

  showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  // --- Helper Methods for Field Errors & Placeholder Validation ---
  addFieldErrorMsg(input, text) {
    if (!input || !input.parentNode) return;
    if (input.parentNode.querySelector('.field-error-msg')) return;
    const wrap = document.createElement('div');
    wrap.className='field-error-msg';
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
      const token = match[0];
      const inner = token.slice(2,-2).trim();
      if (/^(date|time|datetime|uuid|cursor)$/.test(inner)) continue;
      if (/^(date|time|datetime):/.test(inner)) continue;
      if (/^(var:|config:)/.test(inner)) continue;
      invalids.push({ token, index: match.index });
    }
    if (invalids.length) {
      contentInput.classList.add('placeholder-error');
    } else contentInput.classList.remove('placeholder-error');
  }
}

// Initialize manager when page loads
let manager;
document.addEventListener('DOMContentLoaded', () => {
  manager = new SnippetManager();
  let suppressSnippetSubmit = false; // prevents accidental modal close when saving vars
  // Variable autocomplete setup
  const textarea = document.getElementById('snippet-content');
  let acBox = document.createElement('div');
  acBox.id = 'var-autocomplete';
  acBox.style.cssText = 'position:absolute;z-index:99999;background:#fff;border:1px solid #ccc;border-radius:4px;box-shadow:0 2px 4px rgba(0,0,0,.15);font-size:12px;display:none;max-height:180px;overflow:auto;';
  document.body.appendChild(acBox);
  function hideAC(){ acBox.style.display='none'; }
  function showAC(items, rect){
    if (!items.length){ hideAC(); return; }
    acBox.innerHTML = items.map(i=>`<div class="ac-item" data-name="${i}">${i}</div>`).join('');
    acBox.style.left = rect.left + window.scrollX + 'px';
    acBox.style.top = (rect.bottom + window.scrollY) + 'px';
    acBox.style.minWidth = rect.width + 'px';
    acBox.style.display='block';
  }
  acBox.addEventListener('mousedown', (e)=>{
  const tgt = e.target;
  const item = tgt && typeof tgt.closest === 'function' ? tgt.closest('.ac-item') : null;
    if (!item || !textarea) return;
    e.preventDefault();
    const name = item.getAttribute('data-name');
    const start = textarea.selectionStart || 0;
    // Find opening {{var: segment backwards
    const before = textarea.value.slice(0,start);
    const match = /{{var:[^{}]*$/.exec(before);
    if (match){
      const insertPos = match.index + match[0].length;
      const newBefore = before.slice(0, match.index) + '{{var:' + name + '}}';
      const after = textarea.value.slice(start);
      textarea.value = newBefore + after;
      const caret = newBefore.length;
      textarea.setSelectionRange(caret, caret);
      textarea.dispatchEvent(new Event('input', { bubbles:true }));
      hideAC();
    }
  });
  if (textarea){
    textarea.addEventListener('input', ()=>{
      const pos = textarea.selectionStart || 0;
      const before = textarea.value.slice(0,pos);
      const triggerMatch = /{{var:([^{}]*)$/.exec(before);
      if (!triggerMatch){ hideAC(); return; }
      const typed = triggerMatch[1].toLowerCase();
      const vars = (manager.variables||[]).map(v=>v.name).filter(n=>n.toLowerCase().includes(typed)).slice(0,25);
      const rect = textarea.getBoundingClientRect();
      showAC(vars, rect);
    });
    textarea.addEventListener('keydown', (e)=>{
      if (acBox.style.display==='none') return;
      if (e.key==='Escape'){ hideAC(); }
    });
    textarea.addEventListener('blur', ()=> setTimeout(hideAC,150));
  }
  // Placeholder insertion logic
  document.addEventListener('click', (e) => {
    if (e.target.classList && e.target.classList.contains('ph-btn')) {
      // Avoid treating other UI buttons as placeholder inserters
      if (e.target.id === 'save-var-btn') return;
      const textarea = document.getElementById('snippet-content');
      if (!textarea) return;
      if (e.target.classList.contains('ph-guide-toggle')) {
        const guide = document.getElementById('placeholder-guide');
        if (guide) guide.style.display = guide.style.display === 'none' ? 'block' : 'none';
        return;
      }
      if (e.target.classList.contains('ph-var')) {
        const picker = document.getElementById('variable-picker');
        if (picker) {
          const opening = picker.style.display === 'none';
          const guide = document.getElementById('placeholder-guide');
          if (guide && guide.style.display === 'none') guide.style.display = 'block';
          picker.style.display = opening ? 'block' : 'none';
          // Always reload variables so user sees freshest state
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
        const path = prompt('Config path (e.g., modules.textExpansion.enabled):');
        if (!path) return;
        insertAtCursor(textarea, `{{config:${path}}}`);
        return;
      }
      const token = e.target.getAttribute('data-ph');
      if (token) insertAtCursor(textarea, token);
      if (e.target.matches && e.target.matches('[data-ph="{{date}}"], [data-ph="{{time}}"], [data-ph="{{datetime}}"]')) {
        const hint = document.getElementById('placeholder-hint');
        if (hint) {
          hint.style.display='block';
          if (token === '{{date}}') hint.textContent = 'Default {{date}} => YYYY-MM-DD. Add custom: {{date:DD/MM/YYYY}}';
          else if (token === '{{time}}') hint.textContent = 'Default {{time}} => HH:mm. Add seconds: {{time:HH:mm:ss}}';
          else if (token === '{{datetime}}') hint.textContent = 'Default {{datetime}} => ISO (YYYY-MM-DDTHH:mm:ssZ). Custom: {{datetime:YYYY-MM-DD HH:mm}}';
        }
      }
    }
    if (e.target.classList?.contains('var-insert')) {
      const name = e.target.getAttribute('data-name');
      const textarea = document.getElementById('snippet-content');
      insertAtCursor(textarea, `{{var:${name}}}`);
    }
    if (e.target.classList?.contains('var-delete')) {
      const name = e.target.getAttribute('data-name');
      if (confirm(`Delete variable ${name}?`)) {
        chrome.runtime.sendMessage({ type: 'DELETE_VARIABLE', payload: { name } }).then(()=>{
          manager.loadVariables();
          manager.showToast('Variable deleted','success');
        });
      }
    }
  });

  // --- Tab Handling ---
  const tabSnippets = document.getElementById('tab-snippets');
  const tabVariables = document.getElementById('tab-variables');
  const variablesPanel = document.getElementById('variables-panel');
  const snippetGrid = document.getElementById('snippet-grid');
  if (tabSnippets && tabVariables && variablesPanel) {
    const switchTab = (tab) => {
      if (tab === 'snippets') {
        tabSnippets.classList.add('active');
        tabVariables.classList.remove('active');
        snippetGrid.style.display = '';
        document.getElementById('empty-state').style.display = snippetGrid.children.length ? 'none' : '';
        variablesPanel.style.display = 'none';
      } else {
        tabVariables.classList.add('active');
        tabSnippets.classList.remove('active');
        snippetGrid.style.display = 'none';
        document.getElementById('empty-state').style.display = 'none';
        variablesPanel.style.display = '';
        // Always reload latest variables when switching to the tab
        loadAllVariables().then(()=>renderVariablesTable());
      }
    };
    tabSnippets.addEventListener('click', () => switchTab('snippets'));
    tabVariables.addEventListener('click', () => switchTab('variables'));
  }

  // --- Variables Management Panel Logic ---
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
    } catch (e) {
      console.warn('Failed to load variables', e);
      variablesCache = [];
    }
  }

  function filteredVariables() {
    const q = (variablesSearch?.value || '').trim().toLowerCase();
    if (!q) return variablesCache;
    return variablesCache.filter(v => v.name.toLowerCase().includes(q) || (v.value||'').toLowerCase().includes(q));
  }

  function renderVariablesTable() {
    if (!variablesTbody) return;
    const vars = filteredVariables();
    variablesTbody.innerHTML = '';
    if (!vars.length) {
      variablesEmpty.style.display = '';
    } else {
      variablesEmpty.style.display = 'none';
    }
    vars.forEach(variable => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><span class="var-name" data-name="${variable.name}"></span></td>
        <td><span class="var-value" data-name="${variable.name}"></span></td>
        <td class="var-actions">
          <button class="btn btn-small edit-var" data-name="${variable.name}" title="Edit">✏️</button>
          <button class="btn btn-small delete-var" data-name="${variable.name}" title="Delete">🗑️</button>
          <button class="btn btn-small insert-token" data-name="${variable.name}" title="Copy token">⧉</button>
        </td>`;
      variablesTbody.appendChild(tr);
      const nameSpan = tr.querySelector('.var-name');
      const valueSpan = tr.querySelector('.var-value');
      nameSpan.textContent = variable.name;
      valueSpan.textContent = variable.value;
      nameSpan.title = variable.name;
      valueSpan.title = variable.value;
    });
  }

  async function ensureVariablesLoadedThenRender() {
    if (!variablesCache.length) await loadAllVariables();
    renderVariablesTable();
  }

  if (variablesSearch) {
    variablesSearch.addEventListener('input', () => renderVariablesTable());
  }

  function createInlineEdit(tr, variable) {
    tr.innerHTML = '';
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
    saveBtn.textContent = '💾';
    saveBtn.className = 'btn btn-small';
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = '✖';
    cancelBtn.className = 'btn btn-small';
    actionsTd.appendChild(saveBtn);
    actionsTd.appendChild(cancelBtn);
    tr.appendChild(nameTd); tr.appendChild(valueTd); tr.appendChild(actionsTd);
    saveBtn.addEventListener('click', async () => {
      const newName = nameInput.value.trim();
      const newValue = valueInput.value;
      if (!newName) {
        nameInput.focus();
        return;
      }
      // Ensure unique name
      if (newName !== variable?.name && variablesCache.some(v => v.name === newName)) {
        nameInput.classList.add('error');
        if (!nameInput.nextSibling) {
          const dup = document.createElement('div');
          dup.className='inline-error';
          dup.textContent='Duplicate variable name';
          nameTd.appendChild(dup);
        }
        return;
      }
      try {
  await chrome.runtime.sendMessage({ type: 'UPSERT_VARIABLE', payload: { name: newName, value: newValue } });
        await loadAllVariables();
        renderVariablesTable();
        manager.showToast(variable? 'Variable updated':'Variable created','success');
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
        const variable = variablesCache.find(v => v.name === name);
        if (variable) createInlineEdit(tr, variable);
      } else if (target.classList.contains('delete-var')) {
        if (!confirm(`Delete variable ${name}?`)) return;
        try {
          await chrome.runtime.sendMessage({ type: 'DELETE_VARIABLE', name });
          await loadAllVariables();
          renderVariablesTable();
          manager.showToast('Variable deleted','success');
        } catch (err) { console.error('Delete variable failed', err); }
      } else if (target.classList.contains('insert-token')) {
        const token = `{{var:${name}}}`;
        navigator.clipboard.writeText(token).catch(()=>{});
        target.textContent = '✔';
        setTimeout(()=>{ target.textContent='⧉'; }, 1200);
        manager.showToast('Token copied','info');
      }
    });
  }

  async function importVariablesFromFile(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Invalid JSON format');
      // Upsert sequentially (could batch later)
      for (const v of parsed) {
        if (v && typeof v.name === 'string') {
          await chrome.runtime.sendMessage({ type: 'UPSERT_VARIABLE', payload: { name: v.name, value: String(v.value ?? '') } });
        }
      }
      await loadAllVariables();
      renderVariablesTable();
    } catch (err) {
      console.error('Import variables failed', err);
      alert('Import failed: ' + err.message);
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
        const blob = new Blob([JSON.stringify(variablesCache, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'variables-export.json';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(url), 2000);
      } catch (e) {
        console.error('Export variables failed', e);
      }
    });
  }

  // Removed duplicate bridging of top-level var import/export to avoid double dialogs

  // Initial load (snippets already handled by existing code)
  ensureVariablesLoadedThenRender();
  const search = document.getElementById('variable-search');
  if (search) {
    search.addEventListener('input', (e)=>{
      manager.renderVariableList(e.target.value);
    });
  }
  const saveBtn = document.getElementById('save-var-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const nameInput = document.getElementById('new-var-name');
      const valueInput = document.getElementById('new-var-value');
      const name = nameInput.value.trim();
      if (!name) { alert('Variable name required'); return; }
      const value = valueInput.value;
      try {
        suppressSnippetSubmit = true;
        const modalWasOpen = (document.getElementById('snippet-modal')?.style.display === 'flex');
        await chrome.runtime.sendMessage({ type: 'UPSERT_VARIABLE', payload: { name, value } });
        nameInput.value=''; valueInput.value='';
        manager.loadVariables();
        manager.showToast('Variable saved','success');
        setTimeout(()=>{ try { nameInput.focus(); } catch {} }, 30);
        if (modalWasOpen) {
          const m = document.getElementById('snippet-modal');
          if (m && m.style.display === 'none') m.style.display = 'flex';
        }
      } catch { manager.showToast('Failed to save variable','error'); }
      finally { setTimeout(()=>{ suppressSnippetSubmit = false; }, 60); }
    });
  }

  function insertAtCursor(el, text) {
    el.focus();
    if (typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const before = el.value.substring(0, start);
      const after = el.value.substring(end);
      el.value = before + text + after;
      const pos = start + text.length;
      el.selectionStart = el.selectionEnd = pos;
    } else {
      el.value += text;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // --- Live Preview & Placeholder Validation ---
  const contentInput = document.getElementById('snippet-content');
  const previewPanel = document.getElementById('preview-panel');
  const previewBtn = document.getElementById('preview-btn');


  if (contentInput) {
     contentInput.addEventListener('input', () => { manager.validatePlaceholdersLive(); scheduleLivePreview(); });
  }

  let previewTimer;
  function scheduleLivePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(()=>runLivePreview(false), 350); }
  async function runLivePreview(force=false) {
    if (!contentInput || !previewPanel) return;
    if (previewPanel.style.display==='none' && !force) return;
    const raw = contentInput.value;
    previewPanel.textContent = 'Resolving...';
    try {
      const res = await chrome.runtime.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: raw }});
      previewPanel.textContent = res?.success ? res.data.text : raw;
    } catch { previewPanel.textContent = raw; }
  }
  if (previewBtn) {
    previewBtn.addEventListener('click', () => {
      if (!previewPanel) return;
      previewPanel.style.display = 'block';
      manager.validatePlaceholdersLive();
      runLivePreview(true);
    });
  }

  // Removed global addFieldErrorMsg/removeFieldErrorMsg: now class methods
  // Listen for background broadcasts for variables updated (sync when changed elsewhere)
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'VARIABLES_UPDATED') {
      manager.loadVariables();
      // Also refresh variables management panel cache/table if visible
      const panel = document.getElementById('variables-panel');
      if (panel && panel.style.display !== 'none') {
        if (typeof loadAllVariables === 'function') {
          loadAllVariables().then(()=>{
            if (typeof renderVariablesTable === 'function') renderVariablesTable();
          });
        }
      }
    }
  });
  document.addEventListener('vars-updated', () => {
    if (previewPanel && previewPanel.style.display !== 'none') runLivePreview();
  });
  document.addEventListener('keydown', (e) => {
    const tgt = e.target;
    if (tgt && tgt.classList && tgt.classList.contains('var-input') && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      suppressSnippetSubmit = true;
      const btn = document.getElementById('save-var-btn');
      if (btn) btn.click();
    }
  });
  // Guard snippet form submits if suppression flag set
  const snippetForm = document.getElementById('snippet-form');
  if (snippetForm) {
    snippetForm.addEventListener('submit', (ev)=>{
      if (suppressSnippetSubmit) {
        ev.preventDefault(); ev.stopPropagation();
        suppressSnippetSubmit = false; // reset
      }
    }, true);
  }
});

// Handle keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key === 'N') {
    e.preventDefault();
    manager.showCreateModal();
  }
  
  if (e.key === 'Escape') {
    manager.hideModal();
  }
});