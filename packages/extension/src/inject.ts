/**
 * Inject script for page-level functionality
 * This script runs in the page context to access page variables
 */

// Mark that the injection script has been loaded
(window as any).textForgeInjected = true;

// Set up communication with content script
const injectAPI = {
  sendMessage: (message: any) => {
    window.postMessage({
      source: 'textforge-inject',
      ...message
    }, '*');
  },

  onMessage: (callback: (message: any) => void) => {
    window.addEventListener('message', (event) => {
      if (event.data.source === 'textforge-content') {
        callback(event.data);
      }
    });
  }
};

// Export API to global scope
(window as any).textForgeAPI = injectAPI;