// Finds every text that goes through t() in the source, so that none is left untranslated.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

export const sourceFiles = readdirSync(src, { recursive: true })
  .map((name) => String(name).replaceAll('\\', '/'))
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => ({ name, text: readFileSync(join(src, name), 'utf8') }));

export const translatedTexts = () => {
  const found = new Set();
  for (const { name, text } of sourceFiles) {
    const visit = (node) => {
      if (ts.isCallExpression(node) && node.expression.getText() === 't' && ts.isStringLiteral(node.arguments[0])) {
        found.add(node.arguments[0].text);
      }
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  }
  return found;
};
