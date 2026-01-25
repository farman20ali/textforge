/// <reference types="chrome"/>
/**
 * Popup Script
 * Main interface for managing snippets and extension settings
 */

class PopupManager {
  private snippets: any[] = [];
  private config: any = {};
  private stats: any = {};
  private isEnabled: boolean = true;
  
  constructor() {
    this.initialize();
  }
  
  private async initialize() {
    // Small delay to ensure background script is ready
    await new Promise(resolve => setTimeout(resolve, 100));
    
    await this.loadData();
    this.setupEventListeners();
    this.renderSnippets();
    this.updateStats();
    this.updateStatus();
  }
  
  private async loadData() {
    try {
      // Load snippets
      const snippetsResponse = await this.sendMessage({ type: 'GET_SNIPPETS' });
      if (snippetsResponse && snippetsResponse.success) {
        this.snippets = snippetsResponse.data || [];
      } else {
        console.error('Failed to load snippets:', snippetsResponse?.error);
        this.snippets = [];
      }
      
      // Load config
      const configResponse = await this.sendMessage({ type: 'GET_CONFIG' });
      if (configResponse && configResponse.success) {
        this.config = configResponse.data || {};
        this.isEnabled = this.config?.modules?.textExpansion?.enabled !== false;
      } else {
        console.error('Failed to load config:', configResponse?.error);
        this.config = {};
        this.isEnabled = true;
      }
      
      // Load stats
      const statsResponse = await this.sendMessage({ type: 'GET_STATS' });
      if (statsResponse && statsResponse.success) {
        this.stats = statsResponse.data || {};
      } else {
        console.error('Failed to load stats:', statsResponse?.error);
        this.stats = {};
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      // Set default values
      this.snippets = [];
      this.config = {};
      this.stats = {};
      this.isEnabled = true;
    }
  }
  
  private setupEventListeners() {
    // Status toggle
    const statusToggle = document.getElementById('statusToggle');
    statusToggle?.addEventListener('click', this.toggleStatus.bind(this));
    
    // Search box
    const searchBox = document.getElementById('searchBox') as HTMLInputElement;
    searchBox?.addEventListener('input', this.handleSearch.bind(this));
    
    // Action buttons
    document.getElementById('createBtn')?.addEventListener('click', this.createSnippet.bind(this));
    document.getElementById('manageBtn')?.addEventListener('click', () => this.openManager());
    document.getElementById('settingsBtn')?.addEventListener('click', this.openSettings.bind(this));
    
    // Upgrade banner
    document.getElementById('upgradeBanner')?.addEventListener('click', this.showUpgrade.bind(this));
  }
  
  private async toggleStatus() {
    this.isEnabled = !this.isEnabled;
    
    // Update config
    const updatedConfig = {
      ...this.config,
      modules: {
        ...this.config.modules,
        textExpansion: {
          ...this.config.modules.textExpansion,
          enabled: this.isEnabled
        }
      }
    };
    
    await this.sendMessage({
      type: 'UPDATE_CONFIG',
      payload: updatedConfig
    });
    
    this.config = updatedConfig;
    this.updateStatus();
  }
  
  private updateStatus() {
    const toggle = document.getElementById('statusToggle');
    if (toggle) {
      toggle.classList.toggle('active', this.isEnabled);
    }
  }
  
  private handleSearch(event: Event) {
    const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.renderSnippets(searchTerm);
  }
  
  private renderSnippets(searchTerm: string = '') {
    const container = document.getElementById('snippetsList');
    if (!container) return;
    
    // Filter snippets
    const filteredSnippets = this.snippets.filter(snippet => 
      snippet.shortcut.toLowerCase().includes(searchTerm) ||
      snippet.content.toLowerCase().includes(searchTerm) ||
      snippet.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm))
    );
    
    if (filteredSnippets.length === 0) {
      container.innerHTML = this.renderEmptyState(searchTerm);
      return;
    }
    
    container.innerHTML = filteredSnippets
      .slice(0, 10)
      .map(snippet => this.renderSnippetItem(snippet))
      .join('');

    // Insert whole card click
    container.querySelectorAll('.snippet-item').forEach((item, index) => {
      item.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.snippet-actions')) return; // action buttons handle their own
        this.insertSnippet(filteredSnippets[index]);
      });
    });
    // Copy resolved
    container.querySelectorAll('.copy-resolved').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        const sn = filteredSnippets.find(s => s.id === id);
        if (!sn) return;
        const resolved = await this.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: sn.content }});
        if (resolved?.success) {
          try { await navigator.clipboard.writeText(resolved.data.text); } catch {}
          const el = (e.currentTarget as HTMLElement);
          if (el) {
            const original = el.textContent || '📋';
            el.textContent = '✔ Copied';
            el.classList.add('btn-success');
            setTimeout(()=> { if (el && el.isConnected) { el.textContent=original; el.classList.remove('btn-success'); } }, 1200);
          }
        }
      });
    });
    // Inline insert resolved (simulate expansion by directly injecting content at cursor in active tab)
    container.querySelectorAll('.insert-resolved').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        const sn = filteredSnippets.find(s => s.id === id);
        if (!sn) return;
        const resolved = await this.sendMessage({ type: 'RESOLVE_CONTENT', payload: { content: sn.content }});
        if (resolved?.success) {
          const text = resolved.data.text;
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (activeTab?.id) {
              const el = (e.currentTarget as HTMLElement);
              if (el) {
                const original = el.textContent || '✏️';
                el.textContent = '…';
                try {
                  const attemptInsert = () => new Promise<boolean>((resolve)=>{
                    try {
                      chrome.tabs.sendMessage(activeTab.id!, { type: 'DIRECT_INSERT_TEXT', payload: { text } }, () => {
                        if (chrome.runtime.lastError) return resolve(false);
                        resolve(true);
                      });
                    } catch { resolve(false); }
                  });
                  let ok = await attemptInsert();
                  if (!ok) {
                    // Try to inject content script dynamically then retry
                    try {
                      await chrome.scripting.executeScript({ target: { tabId: activeTab.id }, files: ['content.js'] });
                      ok = await attemptInsert();
                    } catch {/* ignore */}
                  }
                  if (!ok) {
                    if (el && el.isConnected) { el.textContent = 'Err'; el.classList.add('btn-error'); }
                  } else {
                    if (el && el.isConnected) { el.textContent = 'Inserted'; el.classList.add('btn-success'); }
                    setTimeout(()=> { try { window.close(); } catch {} }, 500);
                  }
                  setTimeout(()=>{
                    if (el && el.isConnected && el.textContent === 'Err') { el.textContent = original; el.classList.remove('btn-error'); }
                  }, 1500);
                } catch {
                  if (el && el.isConnected) el.textContent = original;
                }
              }
            }
        }
      });
    });

    // Edit snippet (open manager preloaded to edit this snippet)
    container.querySelectorAll('.edit-snippet').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        if (!id) return;
        await this.openManager({ edit: id });
      });
    });
    
    // Show upgrade banner if needed
    this.showUpgradeBannerIfNeeded();
  }
  
  private renderSnippetItem(snippet: any): string {
    const truncatedContent = snippet.content.length > 100 
      ? snippet.content.substring(0, 100) + '...'
      : snippet.content;
      
    const tagsHtml = snippet.tags
      .slice(0, 3)
      .map((tag: string) => `<span class="tag">${tag}</span>`)
      .join('');
    
    return `
      <div class="snippet-item" data-id="${snippet.id}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <div class="snippet-shortcut">${snippet.shortcut}</div>
          <div class="snippet-actions" style="display:flex;gap:4px;">
             <button class="copy-resolved" data-id="${snippet.id}" title="Copy resolved">📋</button>
             <button class="insert-resolved" data-id="${snippet.id}" title="Insert resolved here">✏️</button>
             <button class="edit-snippet" data-id="${snippet.id}" title="Edit snippet">⚙️</button>
          </div>
        </div>
        <div class="snippet-content">${truncatedContent}</div>
        ${tagsHtml ? `<div class="snippet-tags">${tagsHtml}</div>` : ''}
      </div>
    `;
  }
  
  private renderEmptyState(searchTerm: string): string {
    if (searchTerm) {
      return `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <div>No snippets found for "${searchTerm}"</div>
        </div>
      `;
    }
    
    if (this.snippets.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-icon">✨</div>
          <div>No snippets yet</div>
          <div style="font-size: 12px; margin-top: 8px;">Create your first snippet to get started</div>
        </div>
      `;
    }
    
    return '';
  }
  
  private async insertSnippet(snippet: any) {
    // Get active tab
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (activeTab.id) {
      // Send snippet to content script
      chrome.tabs.sendMessage(activeTab.id, {
        type: 'INSERT_SNIPPET',
        payload: { snippet }
      });
      
      // Close popup
      window.close();
    }
  }
  
  private async createSnippet() {
    // For now, open the manager. Later we can add a quick create dialog
    this.openManager();
  }
  
  private async openManager(params?: { search?: string; q?: string; edit?: string }) {
    const baseUrl = chrome.runtime.getURL('manager.html');
    const url = new URL(baseUrl);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.q) url.searchParams.set('q', params.q);
    if (params?.edit) url.searchParams.set('edit', params.edit);
    chrome.tabs.create({ url: url.toString() });
    window.close();
  }
  
  private async openSettings() {
    chrome.tabs.create({
      url: chrome.runtime.getURL('options.html')
    });
    window.close();
  }
  
  private showUpgrade() {
    chrome.tabs.create({
      url: 'https://textblaze-pro.com/upgrade'
    });
    window.close();
  }
  
  private updateStats() {
    const snippetsUsedElement = document.getElementById('snippetsUsed');
    const timeSavedElement = document.getElementById('timeSaved');
    
    if (snippetsUsedElement) {
      snippetsUsedElement.textContent = this.stats.dailyUsage || '0';
    }
    
    if (timeSavedElement) {
      const timeSaved = this.stats.dailyTimeSaved || 0;
      timeSavedElement.textContent = timeSaved > 60 
        ? `${Math.round(timeSaved / 60)}m`
        : `${timeSaved}s`;
    }
  }
  
  private showUpgradeBannerIfNeeded() {
    const banner = document.getElementById('upgradeBanner');
    if (!banner) return;
    
    // Check if user is on free tier and approaching limits
    const isFreeTier = !this.config?.subscription?.tierId || this.config.subscription.tierId === 'free';
    const snippetCount = this.snippets.length;
    const snippetLimit = this.config?.limits?.snippets || 10;
    
    if (isFreeTier && snippetCount >= snippetLimit * 0.8) {
      banner.style.display = 'block';
    } else {
      banner.style.display = 'none';
    }
  }
  
  private sendMessage(message: any): Promise<any> {
    return new Promise((resolve) => {
      console.log('Sending message:', message?.type);
      
      try {
        chrome.runtime.sendMessage(message, (response) => {
          console.log('Received response:', response);
          if (chrome.runtime.lastError) {
            console.warn('Runtime error:', chrome.runtime.lastError.message);
            resolve({ success: false, error: chrome.runtime.lastError.message });
            return;
          }
          if (!response) {
            resolve({ success: false, error: 'No response from background script' });
            return;
          }
          resolve(response);
        });
      } catch (err:any) {
        resolve({ success:false, error: err?.message || 'Failed to send message' });
      }
    });
  }
}

// Initialize popup when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new PopupManager());
} else {
  new PopupManager();
}