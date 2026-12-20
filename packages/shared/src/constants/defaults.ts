/**
 * Default constants and configurations
 * Centralized constants for consistency across modules
 */

// Application constants
export const APP_NAME = 'TextForge';
export const APP_VERSION = '1.0.1';
export const APP_DESCRIPTION = 'Professional text expansion and automation tool';

// Limits and constraints
export const LIMITS = {
  FREE_TIER: {
    SNIPPETS: -1, // unlimited local snippets
    CHARACTERS_PER_SNIPPET: 100000,
    FOLDERS: -1,
    TAGS_PER_SNIPPET: 50
  },
  PRO_TIER: {
    SNIPPETS: -1, // unlimited
    CHARACTERS_PER_SNIPPET: 50000,
    FOLDERS: -1,
    TAGS_PER_SNIPPET: 20
  },
  ENTERPRISE_TIER: {
    SNIPPETS: -1,
    CHARACTERS_PER_SNIPPET: 100000,
    FOLDERS: -1,
    TAGS_PER_SNIPPET: -1,
    TEAM_MEMBERS: 100,
    API_CALLS_PER_MONTH: 10000
  },
  
  // Technical limits
  MAX_SHORTCUT_LENGTH: 50,
  MIN_SHORTCUT_LENGTH: 1,
  MAX_SNIPPET_CONTENT_LENGTH: 100000,
  MAX_TAGS: 50,
  MAX_FOLDER_DEPTH: 5,
  MAX_UPLOAD_SIZE: 10 * 1024 * 1024, // 10MB
};

// Default pricing (in cents to avoid floating point issues)
export const PRICING = {
  FREE: {
    price: 0,
    currency: 'USD',
    billing: 'monthly',
    features: [
      'basic_expansion',
      'local_storage',
      'unlimited_snippets',
      'basic_shortcuts'
    ]
  },
  PRO: {
    price: 499, // $4.99
    currency: 'USD', 
    billing: 'monthly',
    features: [
      'unlimited_snippets',
      'cloud_sync',
      'dynamic_fields',
      'rich_text',
      'analytics',
      'priority_support'
    ]
  },
  ENTERPRISE: {
    price: 2999, // $29.99
    currency: 'USD',
    billing: 'monthly',
    features: [
      'all_pro_features',
      'team_management',
      'api_access',
      'custom_integrations',
      'sso',
      'dedicated_support'
    ]
  }
};

// Default keyboard shortcuts
export const DEFAULT_SHORTCUTS = {
  TOGGLE_EXTENSION: 'Ctrl+Shift+E',
  OPEN_MANAGER: 'Ctrl+Shift+M',
  SEARCH_SNIPPETS: 'Ctrl+Shift+F',
  CREATE_SNIPPET: 'Ctrl+Shift+N',
  EXPAND_LAST: 'Ctrl+Z',
  SHOW_HELP: 'Ctrl+Shift+H'
};

// Supported integrations
export const INTEGRATIONS = {
  GMAIL: {
    name: 'Gmail',
    description: 'Use snippets in Gmail compose window',
    icon: '📧',
    premium: false,
    permissions: ['compose'],
    domains: ['mail.google.com']
  },
  SLACK: {
    name: 'Slack',
    description: 'Expand snippets in Slack messages',
    icon: '💬',
    premium: true,
    permissions: ['messages:write'],
    domains: ['*.slack.com']
  },
  NOTION: {
    name: 'Notion',
    description: 'Use snippets in Notion pages',
    icon: '📝',
    premium: true,
    permissions: ['pages:write'],
    domains: ['notion.so', '*.notion.so']
  },
  DISCORD: {
    name: 'Discord',
    description: 'Expand snippets in Discord chat',
    icon: '🎮',
    premium: true,
    permissions: ['send_messages'],
    domains: ['discord.com', 'discordapp.com']
  },
  TEAMS: {
    name: 'Microsoft Teams',
    description: 'Use snippets in Teams chat',
    icon: '👥',
    premium: true,
    permissions: ['chat:write'],
    domains: ['teams.microsoft.com']
  }
};

// Default field types for dynamic snippets
export const FIELD_TYPES = {
  TEXT: {
    name: 'Text',
    description: 'Single line text input',
    icon: '📝',
    validation: { maxLength: 1000 }
  },
  TEXTAREA: {
    name: 'Long Text',
    description: 'Multi-line text input',
    icon: '📄',
    validation: { maxLength: 5000 }
  },
  DATE: {
    name: 'Date',
    description: 'Date picker',
    icon: '📅',
    format: 'YYYY-MM-DD'
  },
  TIME: {
    name: 'Time',
    description: 'Time picker',
    icon: '🕐',
    format: 'HH:mm'
  },
  CHOICE: {
    name: 'Choice',
    description: 'Dropdown selection',
    icon: '📋',
    validation: { minOptions: 2, maxOptions: 20 }
  },
  NUMBER: {
    name: 'Number',
    description: 'Numeric input',
    icon: '🔢',
    validation: { min: -999999, max: 999999 }
  },
  EMAIL: {
    name: 'Email',
    description: 'Email address input',
    icon: '📧',
    validation: { pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }
  },
  URL: {
    name: 'URL',
    description: 'Web address input',
    icon: '🔗',
    validation: { pattern: '^https?://.*' }
  }
};

// Analytics events
export const ANALYTICS_EVENTS = {
  // User events
  USER_REGISTERED: 'user_registered',
  USER_LOGIN: 'user_login',
  USER_LOGOUT: 'user_logout',
  
  // Snippet events
  SNIPPET_CREATED: 'snippet_created',
  SNIPPET_USED: 'snippet_used',
  SNIPPET_EDITED: 'snippet_edited',
  SNIPPET_DELETED: 'snippet_deleted',
  SNIPPET_SHARED: 'snippet_shared',
  
  // Feature events
  DYNAMIC_FIELD_USED: 'dynamic_field_used',
  INTEGRATION_ENABLED: 'integration_enabled',
  SHORTCUT_USED: 'shortcut_used',
  
  // Business events
  SUBSCRIPTION_STARTED: 'subscription_started',
  SUBSCRIPTION_CANCELLED: 'subscription_cancelled',
  TRIAL_STARTED: 'trial_started',
  TRIAL_CONVERTED: 'trial_converted',
  UPGRADE_PROMPT_SHOWN: 'upgrade_prompt_shown',
  UPGRADE_COMPLETED: 'upgrade_completed',
  
  // Technical events
  EXTENSION_INSTALLED: 'extension_installed',
  EXTENSION_UPDATED: 'extension_updated',
  ERROR_OCCURRED: 'error_occurred',
  PERFORMANCE_MEASURED: 'performance_measured'
};

// Error codes
export const ERROR_CODES = {
  // Authentication errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  
  // Validation errors
  INVALID_INPUT: 'INVALID_INPUT',
  REQUIRED_FIELD: 'REQUIRED_FIELD',
  DUPLICATE_SHORTCUT: 'DUPLICATE_SHORTCUT',
  
  // Limit errors
  SNIPPET_LIMIT_REACHED: 'SNIPPET_LIMIT_REACHED',
  CHARACTER_LIMIT_REACHED: 'CHARACTER_LIMIT_REACHED',
  FOLDER_LIMIT_REACHED: 'FOLDER_LIMIT_REACHED',
  
  // Premium feature errors
  PREMIUM_FEATURE: 'PREMIUM_FEATURE',
  SUBSCRIPTION_REQUIRED: 'SUBSCRIPTION_REQUIRED',
  
  // Technical errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  STORAGE_ERROR: 'STORAGE_ERROR',
  SYNC_ERROR: 'SYNC_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};

// Success messages
export const SUCCESS_MESSAGES = {
  SNIPPET_CREATED: 'Snippet created successfully',
  SNIPPET_UPDATED: 'Snippet updated successfully',
  SNIPPET_DELETED: 'Snippet deleted successfully',
  SETTINGS_SAVED: 'Settings saved successfully',
  SYNC_COMPLETED: 'Sync completed successfully',
  SUBSCRIPTION_ACTIVATED: 'Subscription activated successfully'
};

// Default themes
export const THEMES = {
  LIGHT: {
    name: 'Light',
    colors: {
      primary: '#007ACC',
      secondary: '#FF6B6B',
      success: '#51CF66',
      warning: '#FFD43B',
      error: '#FF6B6B',
      background: '#FFFFFF',
      surface: '#F8F9FA',
      text: '#212529',
      textSecondary: '#6C757D'
    }
  },
  DARK: {
    name: 'Dark',
    colors: {
      primary: '#4A9EFF',
      secondary: '#FF8A80',
      success: '#69F0AE',
      warning: '#FFD54F',
      error: '#FF8A80',
      background: '#1A1A1A',
      surface: '#2D2D2D',
      text: '#FFFFFF',
      textSecondary: '#B0B0B0'
    }
  }
};

// API endpoints
export const API_ENDPOINTS = {
  BASE: '/api/v1',
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    VERIFY: '/auth/verify'
  },
  SNIPPETS: {
    LIST: '/snippets',
    CREATE: '/snippets',
    GET: '/snippets/:id',
    UPDATE: '/snippets/:id',
    DELETE: '/snippets/:id',
    SEARCH: '/snippets/search',
    IMPORT: '/snippets/import',
    EXPORT: '/snippets/export'
  },
  USERS: {
    PROFILE: '/users/profile',
    SETTINGS: '/users/settings',
    SUBSCRIPTION: '/users/subscription',
    STATS: '/users/stats'
  },
  TEAMS: {
    LIST: '/teams',
    CREATE: '/teams',
    GET: '/teams/:id',
    UPDATE: '/teams/:id',
    DELETE: '/teams/:id',
    MEMBERS: '/teams/:id/members',
    SNIPPETS: '/teams/:id/snippets'
  }
};

// Regular expressions
export const REGEX = {
  SHORTCUT: /^[a-zA-Z0-9_-]+$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/.*$/,
  HASHTAG: /#[a-zA-Z0-9_-]+/g,
  MENTION: /@[a-zA-Z0-9_-]+/g,
  DYNAMIC_FIELD: /\{\{([^}]+)\}\}/g
};

// File types
export const SUPPORTED_FILE_TYPES = {
  IMAGES: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
  DOCUMENTS: ['txt', 'md', 'json', 'csv'],
  ARCHIVES: ['zip', 'json'] // for backup/restore
};

// Cache durations (in milliseconds)
export const CACHE_DURATION = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 24 * 60 * 60 * 1000, // 24 hours
  PERSISTENT: 7 * 24 * 60 * 60 * 1000 // 7 days
};