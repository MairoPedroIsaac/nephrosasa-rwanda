// Checks for the first round of safety fixes. Run with: npm test
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import ts from 'typescript';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = readdirSync(src, { recursive: true })
  .map(String)
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => ({ name: name.replaceAll('\\', '/'), text: readFileSync(join(src, name), 'utf8') }));
const page = (name) => files.find((f) => f.name === `app/[locale]/${name}/page.tsx`).text;
const filesWith = (pattern) => files.filter((f) => pattern.test(f.text)).map((f) => f.name);

const load = async (name) => {
  const { outputText } = ts.transpileModule(readFileSync(join(src, name), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript,${encodeURIComponent(outputText)}`);
};

test('blood sugar uses mmol/L and one threshold', async () => {
  const { BLOOD_SUGAR_UNIT, isBloodSugarHigh } = await load('lib/vitals.ts');
  assert.equal(BLOOD_SUGAR_UNIT, 'mmol/L');
  assert.equal(isBloodSugarHigh(5.5), false);
  assert.equal(isBloodSugarHigh(7), false);
  assert.equal(isBloodSugarHigh(7.1), true);
  assert.equal(isBloodSugarHigh(15), true);
  for (const name of ['shared-record/[token]', 'patient/dashboard']) {
    assert.match(page(name), /isBloodSugarHigh\(/);
    assert.match(page(name), /BLOOD_SUGAR_UNIT/);
  }
});

test('shared record has no fixed diagnosis and says readings are self-reported', () => {
  const text = page('shared-record/[token]');
  assert.doesNotMatch(text, /diagnosis_type|Verified Patient/);
  assert.match(text, /Self-reported readings/);
});

test('no signed-in or shared page shows the risk score', () => {
  const portal = files.filter((f) => /\/(patient|doctor|shared-record)\//.test(f.name) && !f.name.includes('doctor/dashboard'));
  assert.ok(portal.length > 8);
  for (const f of portal) assert.doesNotMatch(f.text, /risk|confidence_percentage/i, f.name);
});

test('sharing is paused and links never leave the site', async () => {
  const { RECORD_SHARING_ENABLED } = await load('lib/features.ts');
  assert.equal(RECORD_SHARING_ENABLED, false);
  assert.deepEqual(filesWith(/qrserver/), []);
  for (const name of ['patient/share-record', 'doctor/scan-qr']) assert.match(page(name), /!RECORD_SHARING_ENABLED/);
});

test('only the API client falls back to localhost', () => {
  assert.deepEqual(filesWith(/localhost:8000/), ['lib/api.ts']);
  assert.match(page('register/doctor'), /apiClient\.post\('\/auth\/register\/doctor\/'/);
});
