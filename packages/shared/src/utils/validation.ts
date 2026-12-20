/**
 * Validation schemas using Zod for runtime type checking
 * Ensures data integrity across all modules
 */

import { z } from 'zod';

// Snippet validation
export const SnippetSchema = z.object({
  id: z.string().uuid(),
  shortcut: z.string().min(1).max(50),
  content: z.string().min(1).max(50000),
  description: z.string().optional(),
  folder: z.string().uuid().optional(),
  tags: z.array(z.string()).default([]),
  createdAt: z.date(),
  updatedAt: z.date(),
  userId: z.string().uuid().optional(),
  usageCount: z.number().int().min(0).default(0),
  lastUsed: z.date().optional(),
  richText: z.boolean().default(false),
  shared: z.boolean().default(false),
  teamId: z.string().uuid().optional(),
});

export const CreateSnippetSchema = SnippetSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usageCount: true,
  lastUsed: true,
});

export const UpdateSnippetSchema = CreateSnippetSchema.partial();

// Dynamic field validation
export const DynamicFieldSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  type: z.enum(['text', 'date', 'time', 'choice', 'number', 'email', 'url']),
  label: z.string().min(1).max(200),
  placeholder: z.string().optional(),
  required: z.boolean().default(false),
  defaultValue: z.any().optional(),
  options: z.array(z.string()).optional(),
});

// User validation
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(100),
  avatar: z.string().url().optional(),
  createdAt: z.date(),
  lastLoginAt: z.date(),
});

export const CreateUserSchema = UserSchema.omit({
  id: true,
  createdAt: true,
  lastLoginAt: true,
});

// Subscription validation
export const SubscriptionSchema = z.object({
  tierId: z.string(),
  status: z.enum(['active', 'inactive', 'trial', 'expired', 'cancelled']),
  startDate: z.date(),
  endDate: z.date().optional(),
  trialEndDate: z.date().optional(),
  features: z.array(z.string()),
  limits: z.record(z.string(), z.number()),
});

// Team validation
export const TeamSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  owner: z.string().uuid(),
  createdAt: z.date(),
});

export const CreateTeamSchema = TeamSchema.omit({
  id: true,
  createdAt: true,
});

// API request validation
export const PaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

export const SearchSchema = z.object({
  query: z.string().min(1).max(200),
  tags: z.array(z.string()).optional(),
  folder: z.string().uuid().optional(),
  sortBy: z.enum(['created', 'updated', 'usage', 'name']).default('updated'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Configuration validation
export const AppConfigSchema = z.object({
  app: z.object({
    name: z.string(),
    version: z.string(),
    environment: z.enum(['development', 'staging', 'production']),
    debug: z.boolean(),
    locale: z.string(),
    timezone: z.string(),
  }),
  modules: z.object({
    textExpansion: z.object({
      enabled: z.boolean(),
      triggerMode: z.enum(['space', 'tab', 'enter', 'ctrlSpace', 'immediate']),
      caseSensitive: z.boolean(),
      preserveCase: z.boolean(),
      undoSupport: z.boolean(),
      maxSnippetLength: z.number().int().positive(),
      allowedDomains: z.array(z.string()),
      blockedDomains: z.array(z.string()),
      fieldTypes: z.array(z.string()),
    }),
    // Add other module schemas as needed
  }),
  // Add other top-level schemas as needed
});

// Validation helper functions
export function validateSnippet(data: unknown) {
  return SnippetSchema.safeParse(data);
}

export function validateCreateSnippet(data: unknown) {
  return CreateSnippetSchema.safeParse(data);
}

export function validateUpdateSnippet(data: unknown) {
  return UpdateSnippetSchema.safeParse(data);
}

export function validateUser(data: unknown) {
  return UserSchema.safeParse(data);
}

export function validatePagination(data: unknown) {
  return PaginationSchema.safeParse(data);
}

export function validateSearch(data: unknown) {
  return SearchSchema.safeParse(data);
}

// Custom validation functions
export function isValidShortcut(shortcut: string): boolean {
  // Shortcut should not contain spaces and should be reasonable length
  return /^[a-zA-Z0-9_-]+$/.test(shortcut) && shortcut.length >= 1 && shortcut.length <= 50;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeContent(content: string): string {
  // Remove potentially dangerous HTML/script tags
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

export function validateSnippetContent(content: string): { valid: boolean; error?: string } {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: 'Content cannot be empty' };
  }
  
  if (content.length > 50000) {
    return { valid: false, error: 'Content too long (max 50,000 characters)' };
  }
  
  // Check for suspicious patterns
  const suspiciousPatterns = [
    /<script/i,
    /<iframe/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:text\/html/i
  ];
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(content)) {
      return { valid: false, error: 'Content contains potentially unsafe elements' };
    }
  }
  
  return { valid: true };
}