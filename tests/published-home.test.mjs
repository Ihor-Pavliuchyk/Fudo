import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=(path)=>readFileSync(resolve(root,path),'utf8');
test('The supplied Fudo logo is integrated in shared navigation',()=>{
  for(const name of ['fudo-logo-original.png','fudo-logo.png','fudo-icon.png']) assert.ok(existsSync(resolve(root,'public/brand',name)),name);
  assert.match(read('components/site-header.tsx'),/\/brand\/fudo-logo.png/);
  assert.match(read('app/layout.tsx'),/SiteHeader/);
});
test('Reference-based homepage sections and filters link into team modules',()=>{
  const home=read('app/page.tsx');
  const offers=read('components/home/published-offers.tsx');
  const reviews=read('components/home/reviews.tsx');
  for (const section of ['offers','how-it-works']) assert.ok(home.includes(`id="${section}"`),section);
  assert.ok(home.includes('<Reviews />'));
  assert.ok(reviews.includes('id="reviews"'));
  assert.ok(home.includes('href="/group-orders"'));
  assert.ok(!offers.includes('href="/maps"'));
  assert.ok(offers.includes('/api/catalog/published'));
  assert.ok(offers.includes('/stores/${offer.storeId}/${offer.id}'));
  assert.ok(offers.includes('/stores/${offer.storeId}?mode=published'));
  assert.ok(offers.includes('setSearch') && offers.includes('setCategory'));
  assert.match(offers,/демонстраційні/i);
});
test('The group orders page uses the shared header instead of duplicating nav',()=>{
  assert.doesNotMatch(read('app/group-orders/page.tsx'),/className=\{styles\.header\}/);
  assert.match(read('lib/fudo-group-order.ts'),/export/);
});

test('Homepage offers expose favorites, sorting, minimum discount and transparent detail disclosure',()=>{
  const offers=read('components/home/published-offers.tsx');
  for(const feature of ['fudo-home-favorites','favoritesOnly','minimumDiscount','price-asc','price-desc','offerDetails','aria-live']) assert.ok(offers.includes(feature),feature);
  const home=read('app/page.tsx');
  assert.ok(home.includes('impact-title'));
  assert.ok(home.includes('faq-title'));
  assert.ok(home.includes('не статистика фактично врятованих продуктів'));
});

