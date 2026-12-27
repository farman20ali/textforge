/* TextForge Learning Portal — client-side safe playground, filter, and copy helpers (zero eval) */
(function () {
  'use strict';

  var PRESETS = {
    dates:
      '{{random:Hi,Hello,Hey}} {{cursor}},\n\n' +
      "Just following up on our note. Let's reconnect on {{date:+7d:MMM D, YYYY}}.\n" +
      'Ticket Ref: {{uuid}}',
    page:
      'Page: {{page:title}}\nURL: {{page:url}}\nCaptured: {{date}} {{time}}',
    clipboard:
      'Source: {{page:title}} ({{page:url}})\n> {{clipboard}}',
    selection:
      '**{{uppercase:{{selection}}}}**',
    form:
      'Customer: {{form:customer|label=Customer Name|default=Alex}}\n' +
      'Plan: {{form:plan|select:Free,Pro,Team|default=Pro}}\n' +
      'Follow-up: {{form:due|date|default=today}}\n' +
      'Escalate: {{form:escalate|checkbox|true=YES|false=No|default=false}}\n\n' +
      'Reply drafted for {{form:customer}}.',
    if:
      'Hi {{form:name|default=Alex}},\n\n' +
      '{{if: {{form:plan|select:Free,Pro,Team|default=Pro}} == "Free"}}You can upgrade anytime in Settings.' +
      '{{elseif: plan == "Pro"}}Thanks for being a Pro member!' +
      '{{else}}Your Team admin console is ready.{{endif}}\n' +
      '{{if: {{form:include_docs|checkbox|default=true}}}}Docs: https://farman20ali.github.io/textforge/guide.html{{endif}}',
    repeat:
      'Action Items ({{form:steps|default=3}}):\n' +
      '{{repeat: steps}}- [ ] Step {{index1}}\n{{endrepeat}}',
    invoice:
      'Price: ${{form:price|default=49.99}} x {{form:qty|default=3}}\n' +
      'Subtotal: ${{calc: round(price * qty, 2)}}\n' +
      'Tax (8.25%): ${{calc: round(price * qty * 0.0825, 2)}}\n' +
      'Total: ${{calc: round(price * qty * 1.0825, 2)}}',
    timeboxes:
      'Duration: {{form:mins|default=135}} mins ({{calc: floor(mins / 60)}}h {{calc: mins % 60}}m)\n' +
      'Shipping {{form:items|default=23}} items (10/box): {{calc: ceil(items / 10)}} boxes needed.'
  };

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(d, fmt) {
    if (!fmt) {
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    var monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var h24 = d.getHours();
    var h12 = h24 % 12 || 12;
    var map = {
      YYYY: String(d.getFullYear()),
      MMMM: monthsLong[d.getMonth()],
      MMM: monthsShort[d.getMonth()],
      MM: pad(d.getMonth() + 1),
      M: String(d.getMonth() + 1),
      DD: pad(d.getDate()),
      D: String(d.getDate()),
      HH: pad(h24),
      hh: pad(h12),
      h: String(h12),
      mm: pad(d.getMinutes()),
      ss: pad(d.getSeconds()),
      A: h24 < 12 ? 'AM' : 'PM',
      a: h24 < 12 ? 'am' : 'pm'
    };
    return fmt.replace(/YYYY|MMMM|MMM|MM|M|DD|D|HH|hh|h|mm|ss|A|a/g, function (t) {
      return map[t] || t;
    });
  }

  function resolveDateSpec(spec, now) {
    var m = /^([+-]\d+)([dwmy])(?::(.*))?$/i.exec(spec);
    if (!m) return formatDate(now, spec);
    var amount = parseInt(m[1], 10);
    var unit = m[2].toLowerCase();
    var d = new Date(now.getTime());
    if (unit === 'd') d.setDate(d.getDate() + amount);
    else if (unit === 'w') d.setDate(d.getDate() + amount * 7);
    else if (unit === 'm') d.setMonth(d.getMonth() + amount);
    else if (unit === 'y') d.setFullYear(d.getFullYear() + amount);
    return formatDate(d, (m[3] || '').trim());
  }

  function isTruthy(val) {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return isFinite(val) && val !== 0;
    var s = String(val == null ? '' : val).trim().toLowerCase();
    return s !== '' && s !== 'false' && s !== '0';
  }

  function toNum(val) {
    if (typeof val === 'number') return isFinite(val) ? val : 0;
    if (typeof val === 'boolean') return val ? 1 : 0;
    var n = Number(String(val).trim());
    return isFinite(n) ? n : 0;
  }

  function fmtNum(n) {
    if (!isFinite(n)) return 0;
    return Math.floor(n) === n ? n : Number(n.toPrecision(12));
  }

  function tokenizeExpr(input) {
    var tokens = [];
    var i = 0;
    while (i < input.length) {
      var ch = input[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      var two = input.slice(i, i + 2);
      if (two === '==' || two === '!=' || two === '<=' || two === '>=' || two === '&&' || two === '||') {
        tokens.push({ type: 'op', value: two });
        i += 2;
        continue;
      }
      if (ch === '(' || ch === ')' || ch === ',') {
        tokens.push({ type: ch, value: ch });
        i++;
        continue;
      }
      if ('+-*/%<>!'.indexOf(ch) !== -1) {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        var q = ch;
        i++;
        var out = '';
        while (i < input.length && input[i] !== q) {
          if (input[i] === '\\' && i + 1 < input.length) {
            out += input[i + 1];
            i += 2;
          } else {
            out += input[i++];
          }
        }
        if (input[i] === q) i++;
        tokens.push({ type: 'string', value: out });
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
        var num = '';
        var dot = false;
        while (i < input.length && (/[0-9]/.test(input[i]) || (!dot && input[i] === '.'))) {
          if (input[i] === '.') dot = true;
          num += input[i++];
        }
        tokens.push({ type: 'number', value: num });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        var id = '';
        while (i < input.length && /[a-zA-Z0-9_.]/.test(input[i])) {
          id += input[i++];
        }
        var lower = id.toLowerCase();
        if (lower === 'true' || lower === 'false') tokens.push({ type: 'boolean', value: lower });
        else if (lower === 'and') tokens.push({ type: 'op', value: '&&' });
        else if (lower === 'or') tokens.push({ type: 'op', value: '||' });
        else if (lower === 'not') tokens.push({ type: 'op', value: '!' });
        else tokens.push({ type: 'ident', value: id });
        continue;
      }
      throw new Error('Unexpected character');
    }
    tokens.push({ type: 'eof', value: '' });
    return tokens;
  }

  function callFn(name, args) {
    switch (name.toLowerCase()) {
      case 'round': {
        var f = Math.pow(10, Math.max(0, Math.min(10, Math.trunc(toNum(args[1] || 0)))));
        return Math.round((toNum(args[0] || 0) + Number.EPSILON) * f) / f;
      }
      case 'floor': return Math.floor(toNum(args[0] || 0));
      case 'ceil': return Math.ceil(toNum(args[0] || 0));
      case 'abs': return Math.abs(toNum(args[0] || 0));
      case 'min': return args.length ? Math.min.apply(null, args.map(toNum)) : 0;
      case 'max': return args.length ? Math.max.apply(null, args.map(toNum)) : 0;
      case 'len': return String(args[0] == null ? '' : args[0]).length;
      case 'upper': return String(args[0] == null ? '' : args[0]).toUpperCase();
      case 'lower': return String(args[0] == null ? '' : args[0]).toLowerCase();
      case 'trim': return String(args[0] == null ? '' : args[0]).trim();
      case 'contains':
        return String(args[0] || '').toLowerCase().indexOf(String(args[1] || '').toLowerCase()) !== -1;
      case 'startswith':
        return String(args[0] || '').indexOf(String(args[1] || '')) === 0;
      case 'endswith': {
        var s = String(args[0] || '');
        var sub = String(args[1] || '');
        return sub === '' || s.slice(-sub.length) === sub;
      }
      case 'replace':
        return String(args[0] || '').split(String(args[1] || '')).join(String(args[2] || ''));
      case 'number': return toNum(args[0] || 0);
      case 'text': return String(args[0] == null ? '' : args[0]);
      default: throw new Error('Unknown function: ' + name);
    }
  }

  function evalExpr(expr, scope) {
    var tokens = tokenizeExpr(String(expr || '').trim());
    var pos = 0;
    function peek() { return tokens[pos] || { type: 'eof', value: '' }; }
    function next() { return tokens[pos++]; }

    function parseOr() {
      var left = parseAnd();
      while (peek().type === 'op' && peek().value === '||') {
        next();
        left = isTruthy(left) || isTruthy(parseAnd());
      }
      return left;
    }
    function parseAnd() {
      var left = parseEq();
      while (peek().type === 'op' && peek().value === '&&') {
        next();
        left = isTruthy(left) && isTruthy(parseEq());
      }
      return left;
    }
    function parseEq() {
      var left = parseCmp();
      while (peek().type === 'op' && (peek().value === '==' || peek().value === '!=')) {
        var op = next().value;
        var right = parseCmp();
        var eq = typeof left === 'number' && typeof right === 'number'
          ? left === right
          : String(left).trim() === String(right).trim();
        left = op === '==' ? eq : !eq;
      }
      return left;
    }
    function parseCmp() {
      var left = parseAdd();
      while (peek().type === 'op' && ['<', '<=', '>', '>='].indexOf(peek().value) !== -1) {
        var op = next().value;
        var right = parseAdd();
        var ln = Number(left);
        var rn = Number(right);
        var numBoth = left !== '' && right !== '' && typeof left !== 'boolean' && typeof right !== 'boolean' && isFinite(ln) && isFinite(rn);
        var a = numBoth ? ln : String(left);
        var b = numBoth ? rn : String(right);
        if (op === '<') left = a < b;
        else if (op === '<=') left = a <= b;
        else if (op === '>') left = a > b;
        else left = a >= b;
      }
      return left;
    }
    function parseAdd() {
      var left = parseMul();
      while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        var op = next().value;
        var right = parseMul();
        if (op === '+') {
          if (typeof left === 'string' || typeof right === 'string') {
            var la = Number(left);
            var ra = Number(right);
            if (String(left).trim() !== '' && String(right).trim() !== '' && isFinite(la) && isFinite(ra)) {
              left = fmtNum(la + ra);
            } else {
              left = String(left) + String(right);
            }
          } else {
            left = fmtNum(toNum(left) + toNum(right));
          }
        } else {
          left = fmtNum(toNum(left) - toNum(right));
        }
      }
      return left;
    }
    function parseMul() {
      var left = parseUnary();
      while (peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
        var op = next().value;
        var right = parseUnary();
        var a = toNum(left);
        var b = toNum(right);
        if (op === '*') left = fmtNum(a * b);
        else if (op === '/') left = b === 0 ? 0 : fmtNum(a / b);
        else left = b === 0 ? 0 : fmtNum(a % b);
      }
      return left;
    }
    function parseUnary() {
      if (peek().type === 'op' && ['!', '-', '+'].indexOf(peek().value) !== -1) {
        var op = next().value;
        var v = parseUnary();
        if (op === '!') return !isTruthy(v);
        return op === '-' ? fmtNum(-toNum(v)) : fmtNum(toNum(v));
      }
      return parsePrimary();
    }
    function parsePrimary() {
      var tok = peek();
      if (tok.type === 'number') { next(); return Number(tok.value); }
      if (tok.type === 'string') { next(); return tok.value; }
      if (tok.type === 'boolean') { next(); return tok.value === 'true'; }
      if (tok.type === '(') {
        next();
        var inner = parseOr();
        if (peek().type === ')') next();
        return inner;
      }
      if (tok.type === 'ident') {
        next();
        if (peek().type === '(') {
          next();
          var args = [];
          if (peek().type !== ')') {
            args.push(parseOr());
            while (peek().type === ',') {
              next();
              args.push(parseOr());
            }
          }
          if (peek().type === ')') next();
          return callFn(tok.value, args);
        }
        var k = tok.value.toLowerCase();
        return Object.prototype.hasOwnProperty.call(scope, k) ? scope[k] : '';
      }
      return '';
    }
    return parseOr();
  }

  function formatForLogicHeader(resolved, source, offset) {
    var stack = [];
    for (var i = 0; i < offset; i++) {
      if (source[i] === '{' && source[i + 1] === '{') { stack.push(i); i++; }
      else if (source[i] === '}' && source[i + 1] === '}') { if (stack.length) stack.pop(); i++; }
    }
    if (!stack.length) return resolved;
    var prefix = source.slice(stack[stack.length - 1] + 2, offset).trimStart().toLowerCase();
    var isLogic =
      prefix.indexOf('if:') === 0 ||
      prefix.indexOf('elseif:') === 0 ||
      prefix.indexOf('elif:') === 0 ||
      prefix.indexOf('repeat:') === 0 ||
      prefix.indexOf('calc:') === 0 ||
      prefix.indexOf('=') === 0;
    if (!isLogic) return resolved;
    var trimmed = String(resolved).trim();
    if (/^-?\d+(\.\d+)?$/.test(trimmed) || /^(true|false)$/i.test(trimmed)) return trimmed.toLowerCase();
    return JSON.stringify(resolved);
  }

  function evaluateBlocks(text, scope, depth) {
    if (depth > 15 || !text) return text;
    var tags = [];
    var re = /{{\s*([^{}]+?)\s*}}/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      tags.push({ start: m.index, end: m.index + m[0].length, inner: m[1].trim() });
    }
    for (var i = 0; i < tags.length; i++) {
      var low = tags[i].inner.toLowerCase();
      if (low.indexOf('if:') === 0) {
        var d = 0;
        var branches = [];
        var elseIdx = -1;
        var closeIdx = -1;
        for (var j = i + 1; j < tags.length; j++) {
          var jl = tags[j].inner.toLowerCase();
          if (jl.indexOf('if:') === 0) d++;
          else if (jl === 'endif') {
            if (d === 0) { closeIdx = j; break; }
            d--;
          } else if (d === 0 && (jl.indexOf('elseif:') === 0 || jl.indexOf('elif:') === 0) && elseIdx === -1) {
            branches.push(j);
          } else if (d === 0 && jl === 'else' && elseIdx === -1) {
            elseIdx = j;
          }
        }
        if (closeIdx === -1) continue;
        var condStarts = [i].concat(branches);
        var chosen = '';
        var matched = false;
        for (var b = 0; b < condStarts.length; b++) {
          var ci = condStarts[b];
          var rawCond = tags[ci].inner;
          var expr = rawCond.slice(rawCond.indexOf(':') + 1).trim();
          var nextIdx = b + 1 < condStarts.length ? condStarts[b + 1] : (elseIdx !== -1 ? elseIdx : closeIdx);
          var ok = false;
          try { ok = isTruthy(evalExpr(expr, scope)); } catch (e) { ok = false; }
          if (ok) {
            chosen = text.slice(tags[ci].end, tags[nextIdx].start);
            matched = true;
            break;
          }
        }
        if (!matched && elseIdx !== -1) {
          chosen = text.slice(tags[elseIdx].end, tags[closeIdx].start);
        }
        return evaluateBlocks(
          text.slice(0, tags[i].start) + evaluateBlocks(chosen, scope, depth + 1) + text.slice(tags[closeIdx].end),
          scope,
          depth + 1
        );
      }
      if (low.indexOf('repeat:') === 0) {
        var rd = 0;
        var rClose = -1;
        for (var rj = i + 1; rj < tags.length; rj++) {
          var rjl = tags[rj].inner.toLowerCase();
          if (rjl.indexOf('repeat:') === 0) rd++;
          else if (rjl === 'endrepeat') {
            if (rd === 0) { rClose = rj; break; }
            rd--;
          }
        }
        if (rClose === -1) continue;
        var spec = tags[i].inner.slice(7).trim();
        var asMatch = /^(.*?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i.exec(spec);
        var countExpr = asMatch ? asMatch[1].trim() : spec;
        var loopVar = asMatch ? asMatch[2].trim() : null;
        var count = 0;
        try { count = Math.max(0, Math.min(200, Math.trunc(toNum(evalExpr(countExpr, scope))))); } catch (e) { count = 0; }
        var body = text.slice(tags[i].end, tags[rClose].start);
        var out = '';
        for (var k = 0; k < count; k++) {
          var iterScope = Object.assign({}, scope, { index: k, index1: k + 1 });
          if (loopVar) iterScope[loopVar.toLowerCase()] = k + 1;
          var iterBody = body
            .replace(/{{\s*index\s*}}/gi, String(k))
            .replace(/{{\s*index1\s*}}/gi, String(k + 1));
          if (loopVar) {
            iterBody = iterBody.replace(new RegExp('{{\\s*' + loopVar + '\\s*}}', 'gi'), String(k + 1));
          }
          out += evaluateBlocks(iterBody, iterScope, depth + 1);
        }
        return evaluateBlocks(text.slice(0, tags[i].start) + out + text.slice(tags[rClose].end), scope, depth + 1);
      }
    }
    return text;
  }

  function resolvePlayground(template, inputs) {
    var now = new Date();
    var scope = {};
    Object.keys(inputs).forEach(function (k) { scope[k.toLowerCase()] = inputs[k]; });

    function resolveFormToken(spec) {
      var parts = spec.split('|').map(function (p) { return p.trim(); });
      var name = (parts[0] || '').toLowerCase();
      if (Object.prototype.hasOwnProperty.call(inputs, name) && inputs[name] !== '') {
        return inputs[name];
      }
      var type = 'text';
      var def = '';
      var trueVal = 'true';
      var falseVal = '';
      var options = [];
      for (var i = 1; i < parts.length; i++) {
        var p = parts[i];
        var eq = p.indexOf('=');
        if (eq === -1) {
          var pl = p.toLowerCase();
          if (pl === 'checkbox') type = 'checkbox';
          else if (pl === 'date') type = 'date';
          else if (pl.indexOf('select:') === 0) {
            type = 'select';
            options = p.slice(7).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
          }
        } else {
          var ak = p.slice(0, eq).trim().toLowerCase();
          var av = p.slice(eq + 1).trim();
          if (ak === 'type') type = av.toLowerCase();
          else if (ak === 'default') def = av;
          else if (ak === 'true') trueVal = av;
          else if (ak === 'false') falseVal = av;
          else if (ak === 'options') options = av.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        }
      }
      if (type === 'date' && def.toLowerCase() === 'today') return formatDate(now);
      if (type === 'checkbox') {
        var checked = ['true', '1', 'yes'].indexOf(def.toLowerCase()) !== -1;
        return checked ? trueVal : falseVal;
      }
      if (type === 'select' && !def && options.length) return options[0];
      scope[name] = def;
      return def;
    }

    var text = template;
    for (var pass = 0; pass < 5; pass++) {
      var changed = false;
      text = text.replace(/{{\s*([^{}]+?)\s*}}/g, function (full, inner, offset, src) {
        var low = inner.toLowerCase();
        if (
          low === 'cursor' || low === 'else' || low === 'endif' || low === 'endrepeat' ||
          low === 'index' || low === 'index1' ||
          low.indexOf('if:') === 0 || low.indexOf('elseif:') === 0 || low.indexOf('elif:') === 0 ||
          low.indexOf('repeat:') === 0 || low.indexOf('calc:') === 0 || /^=(?!=)/.test(low) ||
          low.indexOf('uppercase:') === 0 || low.indexOf('lowercase:') === 0 || low.indexOf('capitalize:') === 0
        ) {
          return full;
        }
        var val;
        if (low === 'date') val = formatDate(now);
        else if (low.indexOf('date:') === 0) val = resolveDateSpec(inner.slice(5).trim(), now);
        else if (low === 'time') val = pad(now.getHours()) + ':' + pad(now.getMinutes());
        else if (low.indexOf('time:') === 0) val = formatDate(now, inner.slice(5).trim());
        else if (low === 'datetime' || low === 'now') val = now.toISOString();
        else if (low === 'uuid') val = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : '550e8400-e29b-41d4-a716-446655440000';
        else if (low === 'page:title') val = document.title;
        else if (low === 'page:url') val = window.location.href;
        else if (low === 'clipboard') val = inputs.clipboard || '';
        else if (low === 'selection') val = inputs.selection || '';
        else if (low.indexOf('form:') === 0) val = resolveFormToken(inner.slice(5).trim());
        else if (low.indexOf('random:') === 0) {
          var opts = inner.slice(7).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          val = opts.length ? opts[0] : '';
        } else if (low.indexOf('var:') === 0) {
          var parts = inner.slice(4).split('|');
          val = (parts[1] || '').trim();
        } else {
          return full;
        }
        changed = true;
        return formatForLogicHeader(val, src, offset);
      });
      if (!changed) break;
    }

    text = evaluateBlocks(text, scope, 0);
    text = text.replace(/{{\s*(calc:|=(?!=))\s*([^{}]+?)\s*}}/gi, function (full, _op, expr) {
      try { return String(evalExpr(expr, scope)); } catch (e) { return full; }
    });

    for (var tp = 0; tp < 4; tp++) {
      var tChanged = false;
      text = text.replace(/{{\s*([^{}]+?)\s*}}/g, function (full, inner) {
        var low = inner.toLowerCase();
        if (low.indexOf('uppercase:') === 0) { tChanged = true; return inner.slice(10).trim().toUpperCase(); }
        if (low.indexOf('lowercase:') === 0) { tChanged = true; return inner.slice(10).trim().toLowerCase(); }
        if (low.indexOf('capitalize:') === 0) {
          tChanged = true;
          var v = inner.slice(11).trim();
          return v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : '';
        }
        return full;
      });
      if (!tChanged) break;
    }

    return text.replace(/{{\s*cursor\s*}}/gi, '|');
  }

  // Wire up lesson search filter
  var searchInput = document.getElementById('docs-search');
  var lessonCards = Array.prototype.slice.call(document.querySelectorAll('.lesson-card'));
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      lessonCards.forEach(function (card) {
        if (!q) {
          card.classList.remove('hidden');
          return;
        }
        var hay = ((card.getAttribute('data-keywords') || '') + ' ' + (card.textContent || '')).toLowerCase();
        card.classList.toggle('hidden', hay.indexOf(q) === -1);
      });
    });
  }

  // Wire up Copy buttons
  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-copy-target');
      var el = targetId ? document.getElementById(targetId) : null;
      if (!el) return;
      var text = el.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          var orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = orig; }, 1200);
        });
      }
    });
  });

  // Wire up Playground
  var pgTemplate = document.getElementById('pg-template');
  var pgOutput = document.getElementById('pg-output');
  var varIds = ['price', 'qty', 'mins', 'items', 'plan', 'steps', 'clipboard', 'selection'];

  function renderPlayground() {
    if (!pgTemplate || !pgOutput) return;
    var inputs = {};
    varIds.forEach(function (name) {
      var inp = document.getElementById('pg-' + name);
      if (inp) inputs[name] = inp.value;
    });
    pgOutput.textContent = resolvePlayground(pgTemplate.value, inputs);
  }

  if (pgTemplate) {
    pgTemplate.addEventListener('input', renderPlayground);
    varIds.forEach(function (name) {
      var inp = document.getElementById('pg-' + name);
      if (inp) inp.addEventListener('input', renderPlayground);
    });
    renderPlayground();
  }

  document.querySelectorAll('.try-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-preset');
      if (key && PRESETS[key] && pgTemplate) {
        pgTemplate.value = PRESETS[key];
        renderPlayground();
        var pgSection = document.getElementById('playground');
        if (pgSection && pgSection.scrollIntoView) {
          pgSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });
})();
