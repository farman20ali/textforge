import {
  parseCsvSnippets,
  parseEspansoYaml,
  parseImportedSnippets,
  serializeSnippetsToCsv,
} from '../src/modules/importExport/ImportExportModule';

describe('ImportExportModule', () => {
  test('parses and serializes multi-line CSV snippets cleanly', () => {
    const csv = serializeSnippetsToCsv([
      {
        shortcut: 'sig',
        content: 'Line 1\nLine 2, with comma',
        description: 'Email signature',
        tags: ['work', 'email'],
        folder: 'work',
      },
    ]);

    const parsed = parseCsvSnippets(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual({
      shortcut: 'sig',
      content: 'Line 1\nLine 2, with comma',
      description: 'Email signature',
      tags: ['work', 'email'],
      folder: 'work',
    });
  });

  test('parses Espanso YAML matches including multi-line replace blocks', () => {
    const yaml = `
matches:
  - trigger: ":date"
    replace: "Today is 2026-12-20"
    label: Current Date
  - trigger: ":sig"
    replace: |
      Best regards,
      Ali
`;
    const parsed = parseEspansoYaml(yaml);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      shortcut: ':date',
      content: 'Today is 2026-12-20',
      description: 'Current Date',
      folder: 'imported',
    });
    expect(parsed[1]).toMatchObject({
      shortcut: ':sig',
      content: 'Best regards,\nAli',
    });
  });

  test('parses Text Blaze JSON export format', () => {
    const tbJson = JSON.stringify({
      folders: [
        {
          name: 'Support',
          snippets: [{ shortcut: '/hi', name: 'Greeting', text: 'Hello there!' }],
        },
      ],
    });
    const parsed = parseImportedSnippets('textblaze-export.json', tbJson);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      shortcut: '/hi',
      content: 'Hello there!',
      description: 'Greeting',
      folder: 'support',
      tags: ['textblaze'],
    });
  });
});
