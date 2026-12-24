import ts from 'typescript';
import { relative, dirname, resolve } from 'node:path';
import { Parser } from 'htmlparser2';
const decodeHTML = value => { let text = ''; const parser = new Parser({ ontext: chunk => { text += chunk; } }); parser.end(value); return text; };

const humanAttributes = new Set(['aria-label', 'title', 'placeholder', 'alt', 'label', 'description']);
const machineProperties = new Set(['className', 'id', 'name', 'value', 'type', 'key', 'href', 'src', 'role', 'style', 'format', 'kind', 'status', 'source']);

// Translate authored interface literals at build time, never runtime learner/Moodle content.
export function interfaceCopy(source, filename) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let translator = '__tutorTranslate';
  while (source.includes(translator)) translator += '_';
  const edits = [], keys = new Set();
  const eligible = node => {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (ts.isTypeNode(parent) || ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return false;
      if (ts.isJsxAttribute(parent)) return humanAttributes.has(parent.name.getText(file));
      if (ts.isPropertyAssignment(parent) && parent.initializer === node && machineProperties.has(parent.name.getText(file))) return false;
      if (ts.isCallExpression(parent) && parent.expression.getText(file) === 't') return false;
    }
    return true;
  };
  const human = value => /[áéíóúñü¿¡]|[A-Za-z]{2}\s+[A-Za-záéíóúñ]|^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(value) && !/^(?:https?:|data:|[.#]|\^|<)/.test(value);
  const add = (node, value, jsx = false, values = '') => {
    keys.add(value);
    const call = `${translator}(${JSON.stringify(value)}${values ? `, [${values}]` : ''})`;
    if (ts.isPropertyAssignment(node.parent) && node.parent.initializer === node) {
      let parent = node.parent; let topLevel = true;
      while (parent = parent.parent) if (ts.isFunctionLike(parent)) { topLevel = false; break; }
      if (topLevel) { edits.push({ start: node.parent.getStart(file), end: node.parent.end, text: `get ${node.parent.name.getText(file)}() { return ${call}; }` }); return; }
    }
    edits.push({ start: node.getStart(file), end: node.end, text: jsx ? `{${call}}` : call });
  };
  const visit = node => {
    if (ts.isJsxText(node)) {
      const raw = node.getFullText(file), lines = raw.replace(/\r/g, '').split('\n');
      const value = decodeHTML(lines.map((line, index) => {
        let text = line.replace(/\t/g, ' '); if (index) text = text.trimStart(); if (index < lines.length - 1) text = text.trimEnd(); return text;
      }).filter(Boolean).join(' '));
      if (value.trim() && /[A-Za-záéíóúñ]/.test(value)) { keys.add(value); edits.push({ start: node.pos, end: node.end, text: `{${translator}(${JSON.stringify(value)})}` }); }
      return;
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && eligible(node) && human(node.text)) {
      if (ts.isPropertyAssignment(node.parent) && node.parent.name === node) return;
      if (ts.isJsxAttribute(node.parent)) add(node, node.text, true); else add(node, node.text);
      return;
    }
    if (ts.isTemplateExpression(node) && eligible(node)) {
      const value = node.head.text + node.templateSpans.map((span, index) => `{${index}}${span.literal.text}`).join('');
      if (human(value)) {
        const rendered = node.templateSpans.map(span => {
          const first = edits.length; visit(span.expression);
          const nested = edits.splice(first); const start = span.expression.getStart(file);
          let text = span.expression.getText(file);
          for (const edit of nested.sort((a,b)=>b.start-a.start)) text = text.slice(0,edit.start-start)+edit.text+text.slice(edit.end-start);
          return text;
        });
        add(node, value, false, rendered.join(', ')); return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  let code = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
  if (edits.length) {
    let importPath = relative(dirname(filename), resolve('src/i18n')).replaceAll('\\', '/');
    if (!importPath.startsWith('.')) importPath = './' + importPath;
    code = `import { t as ${translator} } from ${JSON.stringify(importPath)};\n` + code;
  }
  return { code, keys: [...keys] };
}
