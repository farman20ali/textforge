import * as fs from 'fs';
import * as path from 'path';

const EXT_ROOT = fs.existsSync(path.resolve(__dirname, '..', 'package.json'))
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, '..', '..');
const SRC_ROOT = path.join(EXT_ROOT, 'src');

function collectFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

describe('CSP, AMO Safety & Accessibility Checks (B14)', () => {
  test('contains zero innerHTML assignments, zero eval/new Function, and zero inline styles in source', () => {
    const codeFiles = collectFiles(SRC_ROOT, ['.ts', '.js']);
    for (const file of codeFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect({ file, hasInnerHtml: /\.innerHTML\s*=/.test(text) }).toEqual({
        file,
        hasInnerHtml: false,
      });
      expect({ file, hasEval: /\beval\s*\(|new\s+Function\s*\(/.test(text) }).toEqual({
        file,
        hasEval: false,
      });
      expect({ file, hasInlineCssText: /\.style\.cssText\s*=/.test(text) }).toEqual({
        file,
        hasInlineCssText: false,
      });
    }
  });

  test('HTML pages contain no inline style attributes and include accessible titles/labels', () => {
    const htmlFiles = collectFiles(SRC_ROOT, ['.html']);
    expect(htmlFiles.length).toBeGreaterThanOrEqual(4);
    for (const file of htmlFiles) {
      const html = fs.readFileSync(file, 'utf8');
      expect({ file, hasInlineStyle: /\sstyle\s*=/i.test(html) }).toEqual({
        file,
        hasInlineStyle: false,
      });
      expect({ file, hasTitle: /<title>[^<]+<\/title>/i.test(html) }).toEqual({
        file,
        hasTitle: true,
      });
      expect({ file, hasLang: /<html[^>]+lang=/i.test(html) }).toEqual({
        file,
        hasLang: true,
      });
    }
  });

  test('Shadow-DOM overlays declare dialog role, aria-modal, and aria-label', () => {
    const paletteSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'modules', 'palette', 'CommandPalette.ts'),
      'utf8'
    );
    const formSrc = fs.readFileSync(
      path.join(SRC_ROOT, 'modules', 'palette', 'FormModal.ts'),
      'utf8'
    );

    for (const src of [paletteSrc, formSrc]) {
      expect(src).toContain("'role', 'dialog'");
      expect(src).toContain("'aria-modal', 'true'");
      expect(src).toContain("'aria-label'");
    }
  });
});
