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
  PRODUCT_TAGLINE: 'Open-Source, Local-First Text Expansion',
  
  /**
   * Short Name
   * Used in contexts where space is limited (extension badge, notifications)
   */
  PRODUCT_SHORT_NAME: 'TextForge',
  
  /**
   * Full Product Name
   * Complete branding string for formal contexts
   */
  PRODUCT_FULL_NAME: 'TextForge - Local-First Text Expander',
  
  /**
   * Company/Author Name
   */
  COMPANY_NAME: 'alienhub',
  
  /**
   * Homepage URL
   */
  HOMEPAGE_URL: 'https://github.com/farman20ali/textforge',
  
  /**
   * Support/Help URL
   */
  SUPPORT_URL: 'https://github.com/farman20ali/textforge/issues',
  
  /**
   * Documentation URL
   */
  DOCS_URL: 'https://github.com/farman20ali/textforge#documentation',
  
  /**
   * Privacy Policy URL
   */
  PRIVACY_URL: 'https://github.com/farman20ali/textforge/blob/master/PRIVACY.md',
  
  /**
   * Terms of Service URL
   */
  TERMS_URL: 'https://github.com/farman20ali/textforge/blob/master/LICENSE',
  
  /**
   * Omnibox Keyword
   * Keyword used to trigger omnibox search (chrome://omnibox)
   */
  OMNIBOX_KEYWORD: 'tf',
  
  /**
   * Extension Description
   * Used in manifest and store listings
   */
  EXTENSION_DESCRIPTION: 'Open-source, local-first text expansion. Create unlimited shortcuts with dynamic placeholders and variables.',
  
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
    GITHUB: 'https://github.com/farman20ali/textforge',
  },
  
  /**
   * Version Information
   * These are automatically updated by the build system
   */
  VERSION: '1.0.1', // Synced with package.json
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
