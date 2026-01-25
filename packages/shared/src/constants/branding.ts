/**
 * Brand Configuration
 * 
 * Central configuration for all branding and product naming.
 * Change these values to rebrand the entire application.
 * 
 * This enables:
 * - White-label deployments
 * - Rapid rebranding
 * - A/B testing different names
 * - Custom enterprise versions
 */

export const BRANDING = {
  /**
   * Product Name
   * Used in manifest, UI, documentation
   */
  PRODUCT_NAME: 'TextForge',
  
  /**
   * Product Tagline
   * Short description of the product
   */
  PRODUCT_TAGLINE: 'Professional Text Expansion & Automation',
  
  /**
   * Short Name
   * Used in contexts where space is limited (extension badge, notifications)
   */
  PRODUCT_SHORT_NAME: 'TextForge',
  
  /**
   * Full Product Name
   * Complete branding string for formal contexts
   */
  PRODUCT_FULL_NAME: 'TextForge - Text Expansion & Automation',
  
  /**
   * Company/Author Name
   */
  COMPANY_NAME: 'TextForge Team',
  
  /**
   * Homepage URL
   */
  HOMEPAGE_URL: 'https://textforge.app',
  
  /**
   * Support/Help URL
   */
  SUPPORT_URL: 'https://textforge.app/support',
  
  /**
   * Documentation URL
   */
  DOCS_URL: 'https://textforge.app/docs',
  
  /**
   * Privacy Policy URL
   */
  PRIVACY_URL: 'https://textforge.app/privacy',
  
  /**
   * Terms of Service URL
   */
  TERMS_URL: 'https://textforge.app/terms',
  
  /**
   * Omnibox Keyword
   * Keyword used to trigger omnibox search (chrome://omnibox)
   */
  OMNIBOX_KEYWORD: 'tf',
  
  /**
   * Extension Description
   * Used in manifest and store listings
   */
  EXTENSION_DESCRIPTION: 'A powerful, offline-first text expansion and automation tool. Create custom shortcuts that expand into full text, with dynamic placeholders, forms, and automation.',
  
  /**
   * Theme Colors
   */
  COLORS: {
    PRIMARY: '#6366f1', // Indigo
    PRIMARY_DARK: '#4f46e5',
    SUCCESS: '#10b981', // Green
    WARNING: '#f59e0b', // Amber
    ERROR: '#ef4444', // Red
    INFO: '#3b82f6', // Blue
  },
  
  /**
   * Social Links (optional)
   */
  SOCIAL: {
    GITHUB: 'https://github.com/textforge/textforge',
    TWITTER: 'https://twitter.com/textforge',
    DISCORD: 'https://discord.gg/textforge',
  },
  
  /**
   * Version Information
   * These are automatically updated by the build system
   */
  VERSION: '1.0.0', // Synced with package.json
  BUILD_DATE: new Date().toISOString(),
} as const;

/**
 * Type-safe branding access
 */
export type BrandingConfig = typeof BRANDING;

/**
 * Helper to get brand-specific text
 */
export function getBrandText(key: keyof typeof BRANDING): string {
  const value = BRANDING[key];
  return typeof value === 'string' ? value : String(value);
}

/**
 * Alternative Product Name Suggestions
 * 
 * If you want to rebrand, here are other strong options:
 * 
 * - SnippetFlow (focus on workflow)
 * - AutoSnippet (clear automation focus)
 * - SwiftText (emphasizes speed)
 * - MacroMuse (creative, powerful)
 * - PhrasePilot (control and guidance)
 * - ProSnippet (professional)
 * - FluxText (dynamic, evolving)
 * - TypeCraft (crafting text)
 * - QuickPhrase (speed + clarity)
 * - TextVault (secure, organized)
 * 
 * To rebrand: Simply change PRODUCT_NAME and related fields above,
 * then run `npm run build` to regenerate all assets.
 */
