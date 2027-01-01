// Checks for safety, privacy and translation. Run with: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { sourceFiles as files, src, translatedTexts } from './strings.mjs';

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
  assert.equal(isBloodSugarHigh(7), false);
  assert.equal(isBloodSugarHigh(7.1), true);
  for (const name of ['doctor/patients/[id]', 'patient/dashboard']) {
    assert.match(page(name), /isBloodSugarHigh\(/);
    assert.match(page(name), /BLOOD_SUGAR_UNIT/);
  }
});

test('a patient record has no diagnosis and says readings are self-reported', () => {
  assert.doesNotMatch(page('doctor/patients/[id]'), /diagnosis_type|Hypertension/);
  assert.match(page('doctor/patients/[id]'), /Self-reported readings/);
});

test('no signed-in or shared page shows the risk score', () => {
  const portal = files.filter((f) => /\/(patient|doctor|shared-record)\//.test(f.name));
  assert.ok(portal.length > 8);
  for (const f of portal) assert.doesNotMatch(f.text, /risk|confidence_percentage/i, f.name);
});

test('logins and passwords are never kept in the browser', () => {
  assert.deepEqual(filesWith(/access_token|refresh_token|remembered_credentials/), ['lib/session.ts']);
  assert.doesNotMatch(files.find((f) => f.name === 'lib/session.ts').text, /setItem\('(access|refresh)_token/);
  assert.match(page('login'), /setItem\(REMEMBERED_EMAIL, formData\.email\)/);
  assert.deepEqual(filesWith(/Authorization|Bearer/), []);
});

test('share links never leave the site', async () => {
  assert.deepEqual(filesWith(/qrserver/), []);
  const { shareToken } = await load('lib/share-token.ts');
  const token = 'a'.repeat(43);
  assert.equal(shareToken(` https://example.rw/en/shared-record/${token}?x=1 `), token);
  assert.equal(shareToken(token), token);
  for (const text of ['', 'abc', 'https://example.com/page', 'javascript:alert(1)']) assert.equal(shareToken(text), '', text);
});

test('every request goes through this website', () => {
  assert.deepEqual(filesWith(/localhost:8000|NEXT_PUBLIC_API_URL/), []);
});

test('Google Translate can only load on pages without personal data', async () => {
  assert.deepEqual(filesWith(/translate\.google/), ['components/shared/LanguageProvider.tsx']);
  const { isPublicPage } = await load('lib/translate.ts');
  for (const path of ['/', '/en', '/en/about', '/fr/contact', '/rw/privacy-policy/']) assert.equal(isPublicPage(path), true, path);
  for (const path of ['/en/login', '/en/patient/dashboard', '/en/shared-record/abc', '/en/doctor/patients/1', '/en/about/x']) {
    assert.equal(isPublicPage(path), false, path);
  }
});

test('every text has a French and a Kinyarwanda translation', async () => {
  const texts = translatedTexts();
  assert.ok(texts.size > 400);
  for (const lang of ['fr', 'rw']) {
    const { default: words } = await load(`lib/translations/${lang}.ts`);
    assert.deepEqual([...texts].filter((text) => !words[text]), [], lang);
  }
});

test('public pages make no claims that cannot be shown to be true', () => {
  const claims = /Ministry[a-z ]* Approved|MoH Approved|RDPA Compliant|Trusted by|military|Bank-Level|end-to-end encrypted|24\/7 support/i;
  assert.deepEqual(filesWith(claims), []);
});
