import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseBasket,changeQuantity,total} from '../features/catalog/basket.ts';
import {validatePublishedFeed,publishedDiscount} from '../features/catalog/published-model.ts';
import {STORES} from '../features/catalog/model.ts';
const rows=validatePublishedFeed(JSON.parse(readFileSync('data/catalog-published.json','utf8')));
test('six stores with 20 distinct records each',()=>{
  assert.equal(rows.length,120);
  for(const s of STORES)assert.equal(new Set(rows.filter(p=>p.storeId===s.id).map(p=>p.name+p.weight)).size,20);
});
test('photos and simulated discounts',()=>{
  for(const p of rows){
    assert.ok(p.image||new URL(p.photoUrl).protocol==='https:');
    assert.ok(publishedDiscount(p)>=20&&publishedDiscount(p)<=40);
  }
});
test('cart restore, subtotals, removal',()=>{
  const a=rows[0],b=rows.at(-1);
  let c=changeQuantity({},a.id,2);
  c=parseBasket(JSON.stringify(changeQuantity(c,b.id,1)));
  assert.equal(total(rows,c),2*a.priceKop+b.priceKop);
  assert.equal(total(rows.filter(p=>p.storeId===a.storeId),c),2*a.priceKop);
  assert.deepEqual(changeQuantity(c,a.id,-2),{[b.id]:1});
});
test('reject corrupt data and limit quantity',()=>{
  assert.deepEqual(parseBasket('!'),{});
  assert.equal(changeQuantity({},rows[0].id,100)[rows[0].id],99);
});
