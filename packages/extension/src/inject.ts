/**
 * Inject script for page-level functionality
 * This script runs in the page context to access page variables
 */

// Mark that the injection script has been loaded
(window as any).textBlazeInjected = true;

// Set up communication with content script
const injectAPI = {
  sendMessage: (message: any) => {
    window.postMessage({
      source: 'textblaze-inject',
      ...message
    }, '*');
  },

  onMessage: (callback: (message: any) => void) => {
    window.addEventListener('message', (event) => {
      if (event.data.source === 'textblaze-content') {
        callback(event.data);
      }
    });
  }
};

// Export API to global scope
(window as any).textBlazeAPI = injectAPI;

console.log('TextBlaze injection script loaded');