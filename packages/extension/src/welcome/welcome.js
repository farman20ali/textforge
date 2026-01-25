/**
 * Welcome Page JavaScript
 * Handles welcome page interactions
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    const getStartedBtn = document.getElementById('getStartedBtn');
    
    if (getStartedBtn) {
        getStartedBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Open the extension manager page
            chrome.tabs.create({
                url: chrome.runtime.getURL('manager.html')
            });
        });
    }
});