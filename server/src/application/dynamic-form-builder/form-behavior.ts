/**
 * Framework-independent form behavior contract.
 *
 * Stored forms keep author CSS and per-field event scripts. Every renderer
 * (React, Next, Angular, HTML, PHP, Django, Flask, Spring, JSP) uses the same
 * DOM contract: a root marked with `data-df-form` and `scopeClass`, field
 * wrappers marked with `data-field-id`, and CSS rewritten so selectors cannot
 * escape that root. Event scripts run only after the named event fires on a
 * control inside the root. They receive `(event, field, form, value)`.
 */

export const FORM_BEHAVIOR_RUNTIME = 'becafe.formBehavior.v1';

export const FORM_BEHAVIOR_ADAPTERS = [
  'html',
  'javascript',
  'react',
  'next',
  'angular',
  'php',
  'django',
  'flask',
  'spring',
  'jsp',
] as const;

const UNSAFE_CSS = /<\s*\/\s*style|@import|expression\s*\(|javascript\s*:|behavior\s*:|@charset|-moz-binding|binding\s*:/i;
const UNSAFE_SCRIPT = /<\s*\/\s*script|[\u0000]|eval\s*\(|new\s+Function|document\.write|javascript\s*:/i;

export function formScopeClass(formId: string): string {
  const safe = formId.replace(/[^a-zA-Z0-9_-]/g, '') || 'form';
  return `df-form-${safe}`;
}

export function formCssRejection(css: string): string | null {
  if (css.length > 20000) return 'Custom CSS exceeds the 20000 character limit.';
  if (UNSAFE_CSS.test(css)) {
    return 'Custom CSS cannot include imports, expressions, or style-closing markup.';
  }
  return null;
}

const REACT_DOM_EVENTS: Record<string, string[]> = {
  onchange: ['input', 'change'],
  onclick: ['click'],
  ondoubleclick: ['dblclick'],
  onblur: ['blur'],
  onfocus: ['focus'],
  oninput: ['input'],
  onkeydown: ['keydown'],
  onkeyup: ['keyup'],
  onkeypress: ['keypress'],
  onmousedown: ['mousedown'],
  onmouseup: ['mouseup'],
  onmouseenter: ['mouseenter'],
  onmouseleave: ['mouseleave'],
  onsubmit: ['submit'],
  onreset: ['reset'],
  oncontextmenu: ['contextmenu'],
};

export function domEventNames(code: string): string[] {
  const key = code.trim().toLowerCase();
  if (REACT_DOM_EVENTS[key]) return REACT_DOM_EVENTS[key];
  const fallback = key.replace(/^on/, '');
  return fallback ? [fallback] : [];
}

/** Stored catalog name. `onChange` stays the React name on the code, and this is the DOM event. */
export function domEventName(code: string): string {
  const names = domEventNames(code);
  return names.includes('change') ? 'change' : (names[0] ?? '');
}

export function eventScriptRejection(script: string): string | null {
  if (script.length > 8000) return 'Event script exceeds the 8000 character limit.';
  if (UNSAFE_SCRIPT.test(script)) {
    return 'Event script cannot use eval, Function, document.write, or script-closing markup.';
  }
  return null;
}

export function scopeFormCss(css: string, scopeClass: string): string {
  if (!css.trim() || formCssRejection(css)) return '';
  const scope = `.${scopeClass}`;
  return prefixSelectors(css, scope).trim();
}

export function formBehaviorPresentation(formId: string, customCss = '') {
  const scopeClass = formScopeClass(formId);
  return {
    version: 1 as const,
    runtime: FORM_BEHAVIOR_RUNTIME,
    scopeClass,
    scopeAttribute: 'data-df-form',
    fieldAttribute: 'data-field-id',
    scopedCss: scopeFormCss(customCss, scopeClass),
    adapters: [...FORM_BEHAVIOR_ADAPTERS],
    handlerSignature: '(event, field, form, value)',
    clientRuntime: FORM_BEHAVIOR_CLIENT_SOURCE,
  };
}

function prefixSelectors(css: string, scope: string): string {
  let result = '';
  let index = 0;
  while (index < css.length) {
    if (css.startsWith('/*', index)) {
      const end = css.indexOf('*/', index + 2);
      const commentEnd = end === -1 ? css.length : end + 2;
      result += css.slice(index, commentEnd);
      index = commentEnd;
      continue;
    }
    const open = css.indexOf('{', index);
    if (open === -1) {
      result += css.slice(index);
      break;
    }
    const prelude = css.slice(index, open).trim();
    const close = findMatchingBrace(css, open);
    const body = css.slice(open + 1, close);
    const atRule = prelude.startsWith('@');
    const nests =
      atRule &&
      (/^@(media|supports|container|layer)\b/i.test(prelude) || (prelude.startsWith('@layer') && body.includes('{')));
    if (nests || (!atRule && body.includes('{'))) {
      result += `${prelude}{${prefixSelectors(body, scope)}}`;
    } else if (atRule) {
      result += `${prelude}{${body}}`;
    } else {
      const selectors = splitSelectors(prelude).map((selector) => prefixSelector(selector, scope));
      result += `${selectors.filter(Boolean).join(',')}{${body}}`;
    }
    index = close + 1;
  }
  return result;
}

function prefixSelector(selector: string, scope: string): string {
  const trimmed = selector.trim();
  if (!trimmed || trimmed.startsWith(scope)) return trimmed;
  if (trimmed === ':root' || trimmed === 'html' || trimmed === 'body') return scope;
  return `${scope} ${trimmed}`;
}

function splitSelectors(prelude: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  for (const char of prelude) {
    if (char === '(') depth += 1;
    if (char === ')' && depth > 0) depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

function findMatchingBrace(css: string, openIndex: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let index = openIndex; index < css.length; index += 1) {
    const char = css[index];
    if (quote) {
      if (char === '\\') {
        index += 1;
        continue;
      }
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (css.startsWith('/*', index)) {
      const end = css.indexOf('*/', index + 2);
      index = end === -1 ? css.length : end + 1;
      continue;
    }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return css.length - 1;
}

/**
 * Portable binder for non-React hosts. Print `scopedCss` inside the form root,
 * mark the root and fields, then include this script once. Call
 * `beCafeFormBehavior.bind(root, fields)`.
 */
export const FORM_BEHAVIOR_CLIENT_SOURCE = `(function (global) {
  var unsafe = /<\\s*\\/\\s*script|[\\u0000]|eval\\s*\\(|new\\s+Function|document\\.write|javascript\\s*:/i;
  var reactEvents = {
    onchange: ['input', 'change'],
    onclick: ['click'],
    ondoubleclick: ['dblclick'],
    onblur: ['blur'],
    onfocus: ['focus'],
    oninput: ['input'],
    onkeydown: ['keydown'],
    onkeyup: ['keyup'],
    onkeypress: ['keypress'],
    onmousedown: ['mousedown'],
    onmouseup: ['mouseup'],
    onmouseenter: ['mouseenter'],
    onmouseleave: ['mouseleave'],
    onsubmit: ['submit'],
    onreset: ['reset'],
    oncontextmenu: ['contextmenu']
  };
  function domEvents(code) {
    var key = String(code || '').trim().toLowerCase();
    if (reactEvents[key]) return reactEvents[key];
    var fallback = key.replace(/^on/, '');
    return fallback ? [fallback] : [];
  }
  function targets(root, fieldId) {
    var escaped = String(fieldId).replace(/["\\\\]/g, '');
    var host = root.querySelector('[data-field-id="' + escaped + '"]');
    if (!host || !root.contains(host)) return [];
    var controls = host.querySelectorAll('input,select,textarea,button');
    if (controls.length && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(host.tagName)) {
      return Array.prototype.slice.call(controls);
    }
    return [host];
  }
  function bind(root, fields) {
    if (!root || !global.Node || !root.contains) return function () {};
    var cleanups = [];
    (fields || []).forEach(function (field) {
      (field.events || []).forEach(function (binding) {
        var script = binding && binding.script ? String(binding.script) : '';
        var types = domEvents(binding && binding.code);
        if (!script.trim() || !types.length || unsafe.test(script)) return;
        targets(root, field.fieldId || field.name).forEach(function (target) {
          var handler = function (event) {
            if (!root.contains(event.target)) return;
            try {
              var runner = new Function('event', 'field', 'form', 'value', '"use strict";\\n' + script);
              var value = 'value' in target ? target.value : undefined;
              runner(event, target, root, value);
            } catch (error) {
              if (global.console && console.error) console.error('[form-behavior]', error);
            }
          };
          types.forEach(function (type) {
            target.addEventListener(type, handler);
            cleanups.push(function () { target.removeEventListener(type, handler); });
          });
        });
      });
    });
    return function () { cleanups.forEach(function (fn) { fn(); }); };
  }
  global.beCafeFormBehavior = { bind: bind };
})(typeof window !== 'undefined' ? window : globalThis);`;
