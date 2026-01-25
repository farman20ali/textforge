/**
 * Core Configuration Schema
 * All application behavior is controlled through this configuration
 * Zero hardcoded values - everything is parameterized for modularity and monetization
 */

export interface AppConfig {
  // Core application settings
  app: {
    name: string;
    version: string;
    environment: 'development' | 'staging' | 'production';
    debug: boolean;
    locale: string;
    timezone: string;
  };

  // Feature modules configuration
  modules: {
    textExpansion: TextExpansionConfig;
    dynamicFields: DynamicFieldsConfig;
    keyboardShortcuts: KeyboardShortcutsConfig;
    cloudSync: CloudSyncConfig;
    analytics: AnalyticsConfig;
    monetization: MonetizationConfig;
    integrations: IntegrationsConfig;
  };

  // User interface settings
  ui: {
    theme: 'light' | 'dark' | 'auto';
    position: 'floating' | 'sidebar' | 'popup';
    animations: boolean;
    sounds: boolean;
    notifications: boolean;
    shortcuts: Record<string, string>;
  };

  // Storage and data management
  storage: {
    provider: 'local' | 'chrome' | 'firebase' | 'postgres';
    encryption: boolean;
    compression: boolean;
    backups: {
      enabled: boolean;
      frequency: 'daily' | 'weekly' | 'monthly';
      retention: number;
    };
  };

  // API and external services
  apis: {
    backend: APIConfig;
    authentication: APIConfig;
    payment: APIConfig;
    analytics: APIConfig;
    integrations: Record<string, APIConfig>;
  };

  // Market and business settings
  market: {
    region: string;
    currency: string;
    language: string;
    features: string[];
    compliance: {
      gdpr: boolean;
      ccpa: boolean;
      coppa: boolean;
    };
  };
}

export interface TextExpansionConfig {
  enabled: boolean;
  triggerMode: 'space' | 'tab' | 'enter' | 'immediate';
  caseSensitive: boolean;
  preserveCase: boolean;
  undoSupport: boolean;
  maxSnippetLength: number;
  allowedDomains: string[];
  blockedDomains: string[];
  fieldTypes: string[];
}

export interface DynamicFieldsConfig {
  enabled: boolean;
  fieldTypes: {
    text: boolean;
    date: boolean;
    time: boolean;
    choice: boolean;
    number: boolean;
    email: boolean;
    url: boolean;
  };
  defaultValues: Record<string, any>;
  validation: boolean;
  formatting: Record<string, string>;
}

export interface KeyboardShortcutsConfig {
  enabled: boolean;
  globalShortcuts: boolean;
  shortcuts: Record<string, {
    key: string;
    modifiers: string[];
    action: string;
    description: string;
  }>;
  customizable: boolean;
}

export interface CloudSyncConfig {
  enabled: boolean;
  provider: 'firebase' | 'aws' | 'azure' | 'custom';
  realtime: boolean;
  conflictResolution: 'client' | 'server' | 'manual' | 'timestamp';
  encryption: boolean;
  compression: boolean;
  bandwidth: {
    limit: number;
    throttle: boolean;
  };
}

export interface AnalyticsConfig {
  enabled: boolean;
  provider: 'mixpanel' | 'amplitude' | 'custom';
  events: string[];
  privacy: {
    anonymize: boolean;
    optOut: boolean;
    dataRetention: number;
  };
  metrics: {
    usage: boolean;
    performance: boolean;
    errors: boolean;
    business: boolean;
  };
}

export interface MonetizationConfig {
  model: 'freemium' | 'subscription' | 'one-time' | 'enterprise';
  tiers: PricingTier[];
  trial: {
    enabled: boolean;
    duration: number; // days
    features: string[];
  };
  payment: {
    providers: string[];
    currencies: string[];
    billing: 'monthly' | 'yearly' | 'usage';
  };
  features: {
    free: FeatureLimit[];
    premium: FeatureLimit[];
    enterprise: FeatureLimit[];
  };
  upsell: {
    triggers: string[];
    frequency: number;
    messages: Record<string, string>;
  };
}

export interface PricingTier {
  id: string;
  name: string;
  price: number;
  currency: string;
  billing: 'monthly' | 'yearly' | 'lifetime';
  features: string[];
  limits: Record<string, number>;
  popular: boolean;
  enterprise: boolean;
}

export interface FeatureLimit {
  feature: string;
  limit: number; // -1 for unlimited
  resetPeriod?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface IntegrationsConfig {
  enabled: string[];
  available: {
    gmail: IntegrationConfig;
    slack: IntegrationConfig;
    notion: IntegrationConfig;
    discord: IntegrationConfig;
    teams: IntegrationConfig;
    custom: IntegrationConfig[];
  };
}

export interface IntegrationConfig {
  enabled: boolean;
  premium: boolean;
  permissions: string[];
  config: Record<string, any>;
  rateLimit: {
    requests: number;
    window: number;
  };
}

export interface APIConfig {
  name: string;
  url: string;
  key?: string;
  timeout: number;
  retries: number;
  rateLimit: {
    requests: number;
    window: number;
  };
  cache: {
    enabled: boolean;
    duration: number;
  };
}

// Default configuration for development
export const defaultConfig: AppConfig = {
  app: {
    name: "TextBlaze Pro",
    version: "1.0.0",
    environment: "development",
    debug: true,
    locale: "en-US",
    timezone: "UTC"
  },
  modules: {
    textExpansion: {
      enabled: true,
      triggerMode: "space",
      caseSensitive: false,
      preserveCase: true,
      undoSupport: true,
      maxSnippetLength: 10000,
      allowedDomains: ["*"],
      blockedDomains: [],
      fieldTypes: ["input", "textarea", "contenteditable"]
    },
    dynamicFields: {
      enabled: true,
      fieldTypes: {
        text: true,
        date: true,
        time: true,
        choice: true,
        number: true,
        email: true,
        url: true
      },
      defaultValues: {},
      validation: true,
      formatting: {}
    },
    keyboardShortcuts: {
      enabled: true,
      globalShortcuts: true,
      shortcuts: {
        "toggle_expansion": {
          key: "e",
          modifiers: ["ctrl", "shift"],
          action: "toggle_text_expansion",
          description: "Toggle text expansion on/off"
        },
        "open_manager": {
          key: "m",
          modifiers: ["ctrl", "shift"],
          action: "open_snippet_manager", 
          description: "Open snippet manager"
        }
      },
      customizable: true
    },
    cloudSync: {
      enabled: true,
      provider: "firebase",
      realtime: true,
      conflictResolution: "timestamp",
      encryption: true,
      compression: true,
      bandwidth: {
        limit: 1000000, // 1MB
        throttle: true
      }
    },
    analytics: {
      enabled: true,
      provider: "mixpanel",
      events: ["snippet_used", "snippet_created", "snippet_edited", "snippet_deleted"],
      privacy: {
        anonymize: true,
        optOut: true,
        dataRetention: 90
      },
      metrics: {
        usage: true,
        performance: true,
        errors: true,
        business: true
      }
    },
    monetization: {
      model: "freemium",
      tiers: [
        {
          id: "free",
          name: "Free",
          price: 0,
          currency: "USD",
          billing: "monthly",
          features: ["basic_expansion", "10_snippets", "local_storage"],
          limits: { snippets: 10, characters: 1000 },
          popular: false,
          enterprise: false
        },
        {
          id: "pro",
          name: "Pro",
          price: 4.99,
          currency: "USD", 
          billing: "monthly",
          features: ["unlimited_snippets", "cloud_sync", "dynamic_fields", "analytics"],
          limits: { snippets: -1, characters: -1 },
          popular: true,
          enterprise: false
        },
        {
          id: "enterprise",
          name: "Enterprise",
          price: 29.99,
          currency: "USD",
          billing: "monthly", 
          features: ["team_management", "api_access", "priority_support", "custom_integrations"],
          limits: { users: 100, api_calls: 10000 },
          popular: false,
          enterprise: true
        }
      ],
      trial: {
        enabled: true,
        duration: 7,
        features: ["unlimited_snippets", "cloud_sync", "dynamic_fields"]
      },
      payment: {
        providers: ["stripe", "paypal"],
        currencies: ["USD", "EUR", "GBP"],
        billing: "monthly"
      },
      features: {
        free: [
          { feature: "snippets", limit: 10 },
          { feature: "characters_per_snippet", limit: 1000 }
        ],
        premium: [
          { feature: "snippets", limit: -1 },
          { feature: "characters_per_snippet", limit: -1 },
          { feature: "cloud_storage", limit: -1 }
        ],
        enterprise: [
          { feature: "team_users", limit: 100 },
          { feature: "api_calls", limit: 10000, resetPeriod: "monthly" }
        ]
      },
      upsell: {
        triggers: ["snippet_limit_reached", "character_limit_reached", "cloud_sync_attempt"],
        frequency: 3, // days between upsells
        messages: {
          "snippet_limit_reached": "Upgrade to Pro for unlimited snippets!",
          "character_limit_reached": "Need longer snippets? Go Pro!",
          "cloud_sync_attempt": "Sync across devices with Pro!"
        }
      }
    },
    integrations: {
      enabled: ["gmail", "slack"],
      available: {
        gmail: {
          enabled: true,
          premium: false,
          permissions: ["compose"],
          config: {},
          rateLimit: { requests: 100, window: 3600000 }
        },
        slack: {
          enabled: true,
          premium: true,
          permissions: ["messages:write"],
          config: {},
          rateLimit: { requests: 50, window: 3600000 }
        },
        notion: {
          enabled: false,
          premium: true,
          permissions: ["pages:write"],
          config: {},
          rateLimit: { requests: 30, window: 3600000 }
        },
        discord: {
          enabled: false,
          premium: true,
          permissions: ["send_messages"],
          config: {},
          rateLimit: { requests: 100, window: 3600000 }
        },
        teams: {
          enabled: false,
          premium: true,
          permissions: ["chat:write"],
          config: {},
          rateLimit: { requests: 50, window: 3600000 }
        },
        custom: []
      }
    }
  },
  ui: {
    theme: "auto",
    position: "floating",
    animations: true,
    sounds: true,
    notifications: true,
    shortcuts: {
      "toggle": "Ctrl+Shift+E",
      "manager": "Ctrl+Shift+M",
      "search": "Ctrl+Shift+F"
    }
  },
  storage: {
    provider: "chrome",
    encryption: true,
    compression: true,
    backups: {
      enabled: true,
      frequency: "daily",
      retention: 30
    }
  },
  apis: {
    backend: {
      name: "backend",
      url: "https://api.textblaze-pro.com",
      timeout: 5000,
      retries: 3,
      rateLimit: { requests: 1000, window: 3600000 },
      cache: { enabled: true, duration: 300000 }
    },
    authentication: {
      name: "auth",
      url: "https://auth.textblaze-pro.com",
      timeout: 10000,
      retries: 2,
      rateLimit: { requests: 100, window: 3600000 },
      cache: { enabled: false, duration: 0 }
    },
    payment: {
      name: "stripe",
      url: "https://api.stripe.com/v1",
      timeout: 10000,
      retries: 3,
      rateLimit: { requests: 100, window: 3600000 },
      cache: { enabled: false, duration: 0 }
    },
    analytics: {
      name: "mixpanel",
      url: "https://api.mixpanel.com",
      timeout: 5000,
      retries: 2,
      rateLimit: { requests: 1000, window: 3600000 },
      cache: { enabled: false, duration: 0 }
    },
    integrations: {}
  },
  market: {
    region: "US",
    currency: "USD", 
    language: "en",
    features: ["all"],
    compliance: {
      gdpr: true,
      ccpa: true,
      coppa: false
    }
  }
};