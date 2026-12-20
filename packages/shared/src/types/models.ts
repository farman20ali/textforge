/**
 * Shared data models and types
 * Used across all packages for type safety and consistency
 */

export interface Snippet {
  id: string;
  shortcut: string;
  content: string;
  description?: string;
  folder?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  userId?: string;
  
  // Dynamic fields
  fields?: DynamicField[];
  
  // Metadata
  usageCount: number;
  lastUsed?: Date;
  
  // Premium features
  richText?: boolean;
  media?: MediaContent[];
  
  // Sharing and collaboration
  shared: boolean;
  teamId?: string;
  permissions: SnippetPermissions;
}

export interface DynamicField {
  id: string;
  name: string;
  type: 'text' | 'date' | 'time' | 'choice' | 'number' | 'email' | 'url';
  label: string;
  placeholder?: string;
  required: boolean;
  defaultValue?: any;
  validation?: FieldValidation;
  options?: string[]; // for choice type
}

export interface FieldValidation {
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  custom?: string; // custom validation function
}

export interface MediaContent {
  id: string;
  type: 'image' | 'video' | 'audio' | 'file';
  url: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface SnippetPermissions {
  read: string[];
  write: string[];
  delete: string[];
  share: string[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  subscription: Subscription;
  preferences: UserPreferences;
  teams: Team[];
  createdAt: Date;
  lastLoginAt: Date;
  
  // Analytics
  stats: UserStats;
}

export interface Subscription {
  tierId: string;
  status: 'active' | 'inactive' | 'trial' | 'expired' | 'cancelled';
  startDate: Date;
  endDate?: Date;
  trialEndDate?: Date;
  features: string[];
  limits: Record<string, number>;
  paymentMethod?: PaymentMethod;
}

export interface PaymentMethod {
  id: string;
  type: 'card' | 'paypal' | 'bank';
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  notifications: {
    email: boolean;
    push: boolean;
    usage: boolean;
    updates: boolean;
  };
  shortcuts: Record<string, string>;
  privacy: {
    analytics: boolean;
    sharing: boolean;
    publicProfile: boolean;
  };
}

export interface UserStats {
  totalSnippets: number;
  totalUsage: number;
  timesSaved: number; // in seconds
  streakDays: number;
  favoriteSnippets: string[];
  mostUsedTags: string[];
  usageByDay: Record<string, number>;
  usageByApp: Record<string, number>;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  owner: string;
  members: TeamMember[];
  snippets: string[];
  settings: TeamSettings;
  subscription: Subscription;
  createdAt: Date;
}

export interface TeamMember {
  userId: string;
  role: 'owner' | 'admin' | 'editor' | 'viewer';
  permissions: string[];
  joinedAt: Date;
}

export interface TeamSettings {
  allowPublicSnippets: boolean;
  requireApproval: boolean;
  defaultPermissions: string[];
  branding?: TeamBranding;
}

export interface TeamBranding {
  logo?: string;
  colors: {
    primary: string;
    secondary: string;
  };
  customDomain?: string;
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  parent?: string;
  color?: string;
  icon?: string;
  snippets: string[];
  userId: string;
  teamId?: string;
  createdAt: Date;
}

export interface Integration {
  id: string;
  name: string;
  type: 'gmail' | 'slack' | 'notion' | 'discord' | 'teams' | 'custom';
  enabled: boolean;
  config: Record<string, any>;
  credentials?: IntegrationCredentials;
  userId: string;
  teamId?: string;
  createdAt: Date;
}

export interface IntegrationCredentials {
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  webhook?: string;
  expiresAt?: Date;
}

export interface AnalyticsEvent {
  id: string;
  type: string;
  properties: Record<string, any>;
  userId?: string;
  sessionId: string;
  timestamp: Date;
  
  // Context
  browser?: string;
  os?: string;
  device?: string;
  location?: {
    country: string;
    region: string;
    city: string;
  };
}

export interface UsageMetrics {
  snippetsCreated: number;
  snippetsUsed: number;
  timeSaved: number;
  activeUsers: number;
  retention: {
    day1: number;
    day7: number;
    day30: number;
  };
  revenue: {
    mrr: number; // Monthly Recurring Revenue
    arr: number; // Annual Recurring Revenue
    churn: number;
    ltv: number; // Lifetime Value
  };
}

// API Request/Response types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: APIError;
  pagination?: Pagination;
  meta?: Record<string, any>;
}

export interface APIError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

// Event system types
export interface AppEvent {
  type: string;
  payload: any;
  source: string;
  timestamp: Date;
}

// Storage types
export interface StorageProvider {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(): Promise<string[]>;
}

// Module system types
export interface ModuleManifest {
  name: string;
  version: string;
  description: string;
  author: string;
  dependencies: string[];
  permissions: string[];
  config: Record<string, any>;
}

export interface ModuleContext {
  config: any;
  storage: StorageProvider;
  events: EventEmitter;
  api: APIClient;
  logger: Logger;
}

// Utility types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredKeys<T, K extends keyof T> = T & Required<Pick<T, K>>;

// Event emitter interface
export interface EventEmitter {
  on(event: string, listener: (...args: any[]) => void): void;
  off(event: string, listener: (...args: any[]) => void): void;
  emit(event: string, ...args: any[]): void;
}

// API client interface  
export interface APIClient {
  get<T>(url: string, params?: Record<string, any>): Promise<APIResponse<T>>;
  post<T>(url: string, data?: any): Promise<APIResponse<T>>;
  put<T>(url: string, data?: any): Promise<APIResponse<T>>;
  delete<T>(url: string): Promise<APIResponse<T>>;
}

// Logger interface
export interface Logger {
  debug(message: string, meta?: Record<string, any>): void;
  info(message: string, meta?: Record<string, any>): void;
  warn(message: string, meta?: Record<string, any>): void;
  error(message: string, error?: Error, meta?: Record<string, any>): void;
}