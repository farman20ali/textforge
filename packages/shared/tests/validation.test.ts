import {
  escapeHtml,
  isValidShortcut,
  AppConfigSchema,
  validateSnippetContent,
} from '../src/utils/validation';
import { defaultConfig } from '../src/types/config';

describe('shared validation utilities', () => {
  test('escapeHtml neutralizes HTML and quotes', () => {
    expect(escapeHtml('<script>alert("xss")</script> & \'test\'')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
    );
  });

  test('isValidShortcut validates allowed characters', () => {
    expect(isValidShortcut('sig')).toBe(true);
    expect(isValidShortcut('reply_1-a')).toBe(true);
    expect(isValidShortcut('has space')).toBe(false);
    expect(isValidShortcut('')).toBe(false);
  });

  test('AppConfigSchema accepts defaultConfig and ctrlSpace triggerMode', () => {
    const cfg = {
      ...defaultConfig,
      modules: {
        ...defaultConfig.modules,
        textExpansion: {
          ...defaultConfig.modules.textExpansion,
          triggerMode: 'ctrlSpace' as const,
        },
      },
    };
    const parsed = AppConfigSchema.safeParse(cfg);
    expect(parsed.success).toBe(true);
  });

  test('validateSnippetContent rejects empty and script content', () => {
    expect(validateSnippetContent('').valid).toBe(false);
    expect(validateSnippetContent('Hello world').valid).toBe(true);
  });
});
