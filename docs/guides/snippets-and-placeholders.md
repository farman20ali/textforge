# Snippets, Forms & Dynamic Placeholders Guide

This guide explains **how every TextForge placeholder, interactive form, conditional (`if`), loop (`repeat`), and math function (`calc`, `round`, `floor`, etc.) works**, with copy-paste examples you can test immediately.

---

## Quick Map: What Runs Where

| Feature | Syntax Example | Where It's Used |
| --- | --- | --- |
| Dates & Times | `{{date}}`, `{{date:+7d:DD/MM/YYYY}}`, `{{time}}` | Anywhere in a snippet |
| Cursor & IDs | `{{cursor}}`, `{{uuid}}` | Anywhere in a snippet |
| Page Info | `{{page:title}}`, `{{page:url}}` | Any browser tab |
| Clipboard & Selection | `{{clipboard}}`, `{{selection}}` | Any field (see notes below) |
| Variables & Nesting | `{{var:name\|Default}}`, `{{snippet:sig}}`, `{{config:path}}` | Reusable values across snippets |
| Text Transforms | `{{uppercase:text}}`, `{{lowercase:text}}`, `{{capitalize:text}}` | Formatting text or other tokens |
| Random Choice | `{{random:Hi,Hello,Hey}}` | Varied greetings |
| Interactive Forms | `{{form:name\|label=Name}}`, `select`, `textarea`, `checkbox`, `date` | Prompts a popup form before inserting |
| Conditionals | `{{if: qty > 1}}...{{elseif: ...}}...{{else}}...{{endif}}` | Show/hide parts of a reply |
| Loops | `{{repeat: 3}}#{{index1}} {{endrepeat}}` | Repeat lines or numbered items |
| Math & Functions | `{{calc: round(price * 1.08, 2)}}`, `floor(...)`, `ceil(...)` | Totals, invoices, time/unit math |

---

## 1. How to Create & Trigger a Snippet

1. Open the **Snippet Manager** (`Ctrl+Shift+M` or popup → **Manage**).
2. Click **+ New Snippet**, set a **Shortcut** (e.g., `sig`) and **Content**, and save.
3. On a website where you granted permission (via popup → **Enable on this site** or Settings → **Enable Starter Sites**):
   - **Auto-expand:** Type `sig` then press your trigger key (default `Space`).
   - **Command Palette:** Press `Ctrl+Shift+F`, search for the snippet, and press `Enter`.
   - **Popup / Address Bar:** Click the toolbar icon or type `tf sig` in the browser address bar.
   - **Undo:** Press `Ctrl+Z` right after a plain-field expansion to revert it.

---

## 2. Dates, Times, Cursor & Random

- `{{date}}` → `2026-12-26` (today in `YYYY-MM-DD`)
- `{{date:DD/MM/YYYY}}` → `26/12/2026`
- `{{date:+7d}}` → 7 days from today (`+` or `-` with `d` days, `w` weeks, `m` months, `y` years)
- `{{date:-2w:MMM D, YYYY}}` → 2 weeks ago formatted nicely (e.g. `Dec 12, 2026`)
- `{{time}}` → `14:05` (`{{time:hh:mm A}}` → `02:05 PM`, `{{time:HH:mm:ss}}` → `14:05:09`)
- `{{datetime}}` or `{{now}}` → ISO timestamp (`{{datetime:+1d:YYYY-MM-DD HH:mm}}` for custom)
- `{{uuid}}` → random UUID (e.g. `550e8400-e29b-41d4-a716-446655440000`)
- `{{cursor}}` → removes the marker and places your typing cursor right there after expansion
- `{{random:Hi,Hello,Hey there}}` → picks one option at random

**Example — Follow-up reply with cursor placement:**
```text
Hi {{cursor}},

Following up from our call. Let's reconnect on {{date:+7d:MMM D, YYYY}}.
```

---

## 3. Page Title, Page URL, Clipboard & Selection

### `{{page:title}}` and `{{page:url}}`
Inserts the current browser tab's title and full URL. Great for bug reports, bookmarks, or support tickets.

**Example (Shortcut: `bugpage`):**
```text
Page: {{page:title}}
URL: {{page:url}}
Reported on: {{date}} {{time}}
```
When expanded on `https://github.com/farman20ali/textforge`, it inserts the actual tab title and URL.

### `{{clipboard}}`
Inserts whatever text is currently copied to your clipboard.

> **Permission note:** Reading the clipboard uses the optional `clipboardRead` permission. Go to **Settings → Site Access & Permissions → Grant Clipboard Access (`{{clipboard}}`)** to enable it once (stays 100% local).

**Example (Shortcut: `cite`):**
```text
Quoted from {{page:title}} ({{page:url}}):
> {{clipboard}}
```

### `{{selection}}`
Inserts the text you currently have **highlighted/selected** inside the input or editor.

> **Tip:** Since typing a shortcut replaces your selection, `{{selection}}` is best triggered from the **Command Palette (`Ctrl+Shift+F`)** while text is highlighted!

**Example (Shortcut: `wrap` — highlight `hello world`, press `Ctrl+Shift+F`, pick `wrap`):**
```text
**{{uppercase:{{selection}}}}**
```
Output: `**HELLO WORLD**`

---

## 4. Variables, Nested Snippets, Config & Case Transforms

### Persistent Variables: `{{var:name}}` or `{{var:name|Default}}`
1. Open **Manager → Variables** tab and add a variable (e.g., Name: `my_name`, Value: `Ali`).
2. Use `{{var:my_name|Friend}}` in any snippet. If `my_name` exists, it outputs `Ali`; otherwise it falls back to `Friend`.

### Nested Snippets: `{{snippet:shortcut}}`
Embeds another snippet by its shortcut (supports up to 5 levels deep and protects against circular loops):
```text
Thanks for reaching out!

{{snippet:sig}}
```

### Extension Config: `{{config:path}}`
Reads a setting value from TextForge config, e.g. `{{config:modules.textExpansion.triggerMode}}` → `space`.

### Case Transforms
- `{{uppercase:hello}}` → `HELLO`
- `{{lowercase:WORLD}}` → `world`
- `{{capitalize:textForge}}` → `Textforge`
- Can wrap other tokens: `{{uppercase:{{var:team|core}}}}` → `CORE`

---

## 5. Interactive Snippet Forms (`{{form:...}}`)

When a snippet contains one or more `{{form:...}}` tokens, TextForge pauses expansion and opens a clean popup form so you can fill in values before inserting. **Your last-entered values are remembered automatically** (click **Defaults** inside the modal to reset).

### Syntax
```text
{{form:field_name|attr1=val1|attr2=val2}}
```
- **First part (`field_name`)**: unique field name (also becomes a variable you can reference in `{{if:...}}` and `{{calc:...}}`!).
- **Attributes (all optional, separated by `|`):**
  - `type=text` (default), `type=textarea`, `type=select`, `type=checkbox`, `type=date`
    *(Shorthands also work: `|textarea`, `|checkbox`, `|date`, `|select:Opt1,Opt2`)*
  - `label=Your Label` — label shown in the form modal
  - `default=Value` — starting value (`default=today` works for `date`; `default=true` checks a `checkbox`)
  - `placeholder=Hint` — grey placeholder text inside input/textarea
  - `required` or `required=true` — prevents submitting empty
  - `options=A,B,C` — dropdown choices (automatically sets `type=select`)
  - `true=Yes` / `false=No` — text output when a checkbox is checked vs unchecked (default is `true` / empty)

### Complete Form Example (Shortcut: `ticket`)
```text
Customer: {{form:customer|label=Customer Name|required}}
Priority: {{form:priority|type=select|options=Low,Medium,High|default=Medium}}
Follow-up Date: {{form:due|type=date|default=today}}
Summary:
{{form:notes|type=textarea|placeholder=Describe the issue...}}
Escalate: {{form:escalate|type=checkbox|label=Escalate to Tier 2|true=YES|false=No|default=false}}
```
When you type `ticket` + `Space` (or pick it from `Ctrl+Shift+F`), TextForge opens a modal with a text box, dropdown, date picker, multi-line box, and checkbox, then inserts the filled result.

> **Using the same field twice:** Define the options once (`{{form:customer|label=Customer Name|required}}`), and anywhere else in the same snippet just write `{{form:customer}}` — it reuses the same value without creating a duplicate input!

---

## 6. Conditionals (`if` / `elseif` / `else`)

Use `{{if: ...}}` to include or change text based on a form field, persistent variable, `clipboard`, or `selection`.

### Syntax
```text
{{if: condition}}
  text when true
{{elseif: another_condition}}
  text when second condition is true
{{else}}
  fallback text
{{endif}}
```
*(You can omit `{{elseif:...}}` and `{{else}}` if you only need a simple `{{if: ...}}...{{endif}}`.)*

### Supported Operators
- **Compare:** `==` (equals), `!=` (not equals), `<`, `<=`, `>`, `>=`
- **Combine:** `and` / `&&`, `or` / `||`, `not` / `!`
- **Strings:** Wrap literal text in quotes, e.g. `plan == "Pro"`

### Practical `if` Examples

**Example A — Conditional text driven by a form dropdown:**
```text
Hi {{form:name|default=there}},

{{if: {{form:plan|select:Free,Pro,Team|default=Free}} == "Free"}}
You can upgrade anytime from your billing tab.
{{elseif: plan == "Pro"}}
Thanks for being a Pro member!
{{else}}
Your Team admin console is ready for your group.
{{endif}}
```
> **Important rule:** Every form field you want in the popup modal must appear as `{{form:...}}` at least once in the snippet (either in the body or directly inside the `{{if: ...}}` condition). Once declared, you can refer to it by its short name (like `plan`) in later `{{elseif:}}`, `{{if:}}`, or `{{calc:}}` tags!

**Example B — Checkbox that toggles an entire paragraph (without printing `"true"`):**
```text
Thanks for writing in!
{{if: {{form:include_docs|checkbox|label=Include docs link|default=true}}}}
You can also check our setup guide: https://farman20ali.github.io/textforge/
{{endif}}
```
*(When checked, `{{form:include_docs|...}}` resolves to `true`, so the paragraph appears. When unchecked, it resolves to `""` which is falsy, so the paragraph is omitted cleanly.)*

**Example C — Check if clipboard isn't empty:**
```text
{{if: len(clipboard) > 0}}Reference: {{clipboard}}{{else}}No reference copied.{{endif}}
```

---

## 7. Loops (`repeat`)

Repeat a block `N` times using a number, a form field, or a math expression.

### Syntax
- `{{repeat: 3}}...{{endrepeat}}`
- `{{repeat: count as item}}...{{endrepeat}}`

Inside the loop:
- `{{index}}` → `0, 1, 2, ...`
- `{{index1}}` → `1, 2, 3, ...`
- `{{item}}` (when using `as item`) → `1, 2, 3, ...`

*(Capped at 200 iterations for safety.)*

**Example — Dynamic numbered checklist:**
```text
Action items ({{form:steps|default=3}}):
{{repeat: steps}}- [ ] Step {{index1}}
{{endrepeat}}
```
If `steps` is `3`, outputs:
```text
Action items (3):
- [ ] Step 1
- [ ] Step 2
- [ ] Step 3
```

---

## 8. Math & Functions (`calc`, `round`, `floor`, `ceil`, etc.)

Math and helper functions are **NOT** standalone `{{round:...}}` tags — **they go inside `{{calc: ...}}`, `{{= ...}}`, or `{{if: ...}}`**!

All expressions are evaluated by TextForge's built-in CSP-safe parser (`SafeTemplateEvaluator.ts`) with **zero `eval()`**.

### Where to Use Math Functions

| Function | What It Does | Example | Output |
| --- | --- | --- | --- |
| `round(x)` / `round(x, decimals)` | Rounds to nearest integer or `N` decimals | `{{calc: round(19.95 * 1.0825, 2)}}` | `21.6` |
| `floor(x)` | Rounds **down** to whole integer | `{{calc: floor(135 / 60)}}` | `2` |
| `ceil(x)` | Rounds **up** to whole integer | `{{calc: ceil(23 / 10)}}` | `3` |
| `abs(x)` | Absolute (non-negative) value | `{{calc: abs(10 - 25)}}` | `15` |
| `min(a, b, ...)` | Smallest value | `{{calc: min(discount, 50)}}` | caps at `50` |
| `max(a, b, ...)` | Largest value | `{{calc: max(balance, 0)}}` | never below `0` |

### Built-in Text Helpers (also for `{{calc: ...}}`, `{{= ...}}`, `{{if: ...}}`)

| Function | What It Does | Example |
| --- | --- | --- |
| `len(s)` | Character count | `{{if: len(notes) > 100}}Long note{{endif}}` |
| `upper(s)` / `lower(s)` / `trim(s)` | Uppercase, lowercase, trim spaces | `{{= upper(trim(code))}}` |
| `contains(s, sub)` | Case-insensitive substring check (`true`/`false`) | `{{if: contains(clipboard, "ERROR")}}Urgent{{endif}}` |
| `startswith(s, p)` / `endswith(s, p)` | Prefix / suffix check | `{{if: startswith(url, "https://")}}Secure{{endif}}` |
| `replace(s, old, new)` | Replace all occurrences | `{{= replace(tag, " ", "-")}}` |
| `number(v)` / `text(v)` | Convert between number and text | `{{calc: number(qty) + 1}}` |

### Real-World Math Examples

**1. Invoice quote with tax (`round`):**
```text
Item price: ${{form:price|default=49.99}} × {{form:qty|default=3}}
Subtotal: ${{calc: round(price * qty, 2)}}
Tax (8.25%): ${{calc: round(price * qty * 0.0825, 2)}}
Total: ${{calc: round(price * qty * 1.0825, 2)}}
```

**2. Convert total minutes into hours & minutes (`floor` + `%`):**
```text
Duration: {{form:mins|label=Total Minutes|default=135}} mins ({{calc: floor(mins / 60)}}h {{calc: mins % 60}}m)
```
Output: `Duration: 135 mins (2h 15m)`

**3. Pagination / box count (`ceil`):**
```text
Shipping {{form:items|default=23}} items (10 per box) → {{calc: ceil(items / 10)}} boxes needed.
```
Output: `Shipping 23 items (10 per box) → 3 boxes needed.`

---

## 9. Library Tools (Fuzzy Search, Bulk Edit, Trash, Duplicates & Export)

- **Fuzzy Search:** Type partial/abbreviated letters (e.g. `tmg` matches `thanks_msg`) in the Manager search bar, Popup, or Command Palette (`Ctrl+Shift+F`).
- **Bulk Edit:** Check the box on multiple snippet cards to show the bulk action bar (Move Folder, + Tag, ★ Favorite, Trash).
- **Soft-Delete Trash & Restore:** Deleting a snippet moves it to **Trash** (with an instant **Undo** toast). Open the **Trash** folder in the sidebar to restore or permanently delete snippets.
- **Duplicate Detection:** When snippets share a shortcut or identical content, a **Duplicates** filter pill appears in the Manager toolbar.
- **Import & Export:** Import from TextForge JSON, Text Blaze JSON, CSV, or Espanso YAML; export to **JSON**, **CSV**, or **Espanso YAML**.
