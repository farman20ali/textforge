/**
 * Utility helper functions
 * Shared across all modules for consistency
 */

// ID generation
export function generateId(): string {
  return crypto.randomUUID();
}

export function generateShortId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Date utilities
export function formatDate(date: Date, format: 'short' | 'long' | 'time' = 'short'): string {
  const optionsMap: Record<string, Intl.DateTimeFormatOptions> = {
    short: { year: 'numeric', month: 'short', day: 'numeric' },
    long: { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    time: { hour: '2-digit', minute: '2-digit' }
  };
  const options = optionsMap[format];
  
  return date.toLocaleDateString('en-US', options);
}

export function timeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  
  return formatDate(date);
}

// String utilities
export function truncate(text: string, length: number = 100): string {
  if (text.length <= length) return text;
  return text.substring(0, length - 3) + '...';
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function camelCase(str: string): string {
  return str.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
}

export function kebabCase(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

// Array utilities
export function unique<T>(array: T[]): T[] {
  return [...new Set(array)];
}

export function groupBy<T, K extends keyof any>(
  array: T[],
  key: (item: T) => K
): Record<K, T[]> {
  return array.reduce((groups, item) => {
    const group = key(item);
    groups[group] = groups[group] || [];
    groups[group].push(item);
    return groups;
  }, {} as Record<K, T[]>);
}

export function sortBy<T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

// Object utilities
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function omit<T, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
}

export function pick<T extends Record<string, any>, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
}

export function isEmpty(value: any): boolean {
  if (value == null) return true;
  if (Array.isArray(value) || typeof value === 'string') return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

// Async utilities
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Storage utilities
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// URL utilities
export function parseUrl(url: string): { domain: string; path: string; protocol: string } | null {
  try {
    const parsed = new URL(url);
    return {
      domain: parsed.hostname,
      path: parsed.pathname,
      protocol: parsed.protocol
    };
  } catch {
    return null;
  }
}

export function isValidDomain(domain: string): boolean {
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return domainRegex.test(domain);
}

// Error utilities
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public meta?: Record<string, any>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function createErrorResponse(error: Error, code?: string) {
  return {
    success: false,
    error: {
      message: error.message,
      code: code || 'UNKNOWN_ERROR',
      ...(error instanceof AppError && { 
        statusCode: error.statusCode,
        meta: error.meta 
      })
    }
  };
}

// Encryption utilities (basic)
export function simpleHash(input: string): string {
  let hash = 0;
  if (input.length === 0) return hash.toString();
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString();
}

// Analytics utilities
export function calculateTimeSaved(usageCount: number, avgSnippetLength: number = 20): number {
  // Assume average typing speed of 40 WPM (200 characters per minute)
  const charactersPerSecond = 200 / 60;
  const timePerSnippet = avgSnippetLength / charactersPerSecond;
  return Math.round(usageCount * timePerSnippet);
}

export function calculateRetention(users: { createdAt: Date; lastLoginAt: Date }[]): {
  day1: number;
  day7: number;
  day30: number;
} {
  const now = new Date();
  const day1 = 24 * 60 * 60 * 1000;
  const day7 = 7 * day1;
  const day30 = 30 * day1;
  
  const activeUsers = {
    day1: users.filter(u => now.getTime() - u.lastLoginAt.getTime() <= day1).length,
    day7: users.filter(u => now.getTime() - u.lastLoginAt.getTime() <= day7).length,
    day30: users.filter(u => now.getTime() - u.lastLoginAt.getTime() <= day30).length,
  };
  
  const totalUsers = users.length;
  
  return {
    day1: totalUsers > 0 ? (activeUsers.day1 / totalUsers) * 100 : 0,
    day7: totalUsers > 0 ? (activeUsers.day7 / totalUsers) * 100 : 0,
    day30: totalUsers > 0 ? (activeUsers.day30 / totalUsers) * 100 : 0,
  };
}

// Feature flag utilities
export function isFeatureEnabled(feature: string, config: any, defaultValue: boolean = false): boolean {
  try {
    const features = config?.features || config?.modules?.[feature] || {};
    return features.enabled ?? features[feature] ?? defaultValue;
  } catch {
    return defaultValue;
  }
}

// Environment utilities
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.document !== 'undefined';
}

export function isExtension(): boolean {
  return typeof globalThis !== 'undefined' && 
         'chrome' in globalThis && 
         (globalThis as any).chrome?.runtime?.id;
}