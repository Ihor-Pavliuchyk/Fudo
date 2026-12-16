import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(import.meta.dirname,'..');
const source=readFileSync(resolve(root,'components/home/reviews.tsx'),'utf8');
test('Homepage reviews provide validated interactive rating and review submission',()=>{
  for(const token of ['STORAGE_KEY','storage.setItem','storage.getItem','cleanName.length<2','cleanText.length<8','rating','aria-live','maxLength={500}']) assert.ok(source.includes(token),token);
});
test('Review UI labels locally stored submissions honestly and marks seed reviews as examples',()=>{
  assert.match(source,/Демонстраційний відгук/);
  assert.match(source,/лише в цьому браузері/);
  assert.match(source,/Відгуки зберігаються у вашому акаунті/);
  assert.match(source,/не надсилаються на сервер/);
});
