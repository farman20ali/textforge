// Export all types and utilities
export * from './types/config';
export * from './types/models';
export * from './types/messages';
export * from './utils/validation';
export * from './utils/helpers';
export * from './constants/defaults';
export * from './constants/branding';

// Export constants that other packages might need
export const ANALYTICS_EVENTS = {
  SNIPPET_EXPANSION: 'snippet_expansion',
  SNIPPET_CREATED: 'snippet_created',
  FEATURE_USED: 'feature_used',
  ERROR_OCCURRED: 'error_occurred'
} as const;
