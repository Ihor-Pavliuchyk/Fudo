import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../lib/shopping-store.ts';
const cart='fudo:catalog:cart:v2',order='fudo:group-order:week1';
test('Account changes survive reopening and are separate from a second account',async()=>{
  const records=new Map();
  const open=owner=>createStore({owner,version:0,data:records.get(owner)||{}},()=>{},async msg=>{
    records.set(msg.owner,{...records.get(msg.owner),...msg.changes});
    return 'ok';
  });
  const store=open('a');
  store.setItem(cart,'{"bread":2}');
  assert(await store.flush());
  assert.equal(open('a').getItem(cart),'{"bread":2}');
  assert.equal(open('b').getItem(cart),null);
});
test('One batch for related changes and sequential versions during slow writes',async()=>{
  const writes=[];
  let release;
  const gate=new Promise(resolve=>release=resolve);
  const store=createStore({owner:'a',version:4,data:{}},()=>{},async m=>{
    writes.push(m);await gate;return 'ok';
  });
  store.setItem(order,'{"id":"a"}');
  store.setItem(cart,'{}');
  await Promise.resolve();
  store.removeItem(order);
  release();
  assert(await store.flush());
  assert.deepEqual(writes.map(m=>m.version),[4,5]);
  assert.deepEqual(writes[0].changes,{[order]:{id:'a'},[cart]:{}});
  assert.deepEqual(writes[1].changes,{[order]:null});
  assert.equal(store.busy(),false);
});
test('Conflicts are visible and stop subsequent overwrites',async()=>{
  let warning='',calls=0;
  const store=createStore({owner:'a',version:1,data:{}},s=>warning=s,async()=>{calls++;return 'conflict'});
  store.setItem(cart,'{}');
  assert.equal(await store.flush(),false);
  store.setItem(cart,'{"bread":1}');
  assert.equal(await store.flush(),false);
  assert.equal(calls,1);
  assert.match(warning,/не збережено/);
});
