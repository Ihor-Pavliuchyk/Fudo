import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recruitmentDeadlineError,recruitmentDeadlineOptions,recruitmentOpeningError} from '../features/communities/recruitment-time.ts';
import {runAction,CommunityError} from '../features/communities/service.ts';
const ms=Date.parse;
const winter='2026-12-17';
const at=(time,day=winter)=>`${day}T${time}+02:00`;
test('opening starts at 05:00 Kyiv, no recruitment at night',()=>{
 for(const t of ['00:00:00','02:10:00','04:59:59'])assert.ok(recruitmentOpeningError(ms(at(t))));
 assert.equal(recruitmentOpeningError(ms(at('05:00:00'))),null);
 assert.deepEqual(recruitmentDeadlineOptions(ms(at('04:59:00'))),[]);
});
test('exact four-hour deadline allowed; past, invalid, longer and future days rejected',()=>{
 const now=ms(at('10:00:00'));
 assert.equal(recruitmentDeadlineError(at('14:00:00'),now),null);
 for(const d of [at('10:00:00'),at('09:59:00'),at('14:00:01'),at('10:00:00','2026-12-18'),at('10:00:00','2027-01-17'),'bad'])assert.ok(recruitmentDeadlineError(d,now));
});
test('midnight is the final deadline, not tomorrow morning',()=>{
 const now=ms(at('22:30:00'));
 assert.equal(recruitmentDeadlineError(at('00:00:00','2026-12-18'),now),null);
 assert.ok(recruitmentDeadlineError(at('00:00:01','2026-12-18'),now));
 const opts=recruitmentDeadlineOptions(now);
 assert.equal(opts[0].label,'22:35');assert.equal(opts.at(-1).label,'00:00 (опівночі)');
 assert.ok(opts.every(o=>!recruitmentDeadlineError(o.value,now)));
});
test('summer Kyiv timezone and 05:00 boundary',()=>{
 const now=ms('2027-07-10T05:00:00+03:00');
 assert.equal(recruitmentOpeningError(now),null);
 assert.ok(recruitmentOpeningError(now-1));
 assert.equal(recruitmentDeadlineError('2027-07-10T09:00:00+03:00',now),null);
 assert.equal(recruitmentDeadlineOptions(now).at(-1).label,'09:00');
});
test('server service rejects invalid direct submissions before DB writes',async t=>{
 const db={$transaction:fn=>fn({})};
 const data={kind:'TEMPORARY',name:'Піца',description:'',category:'Друзі',avatar:'pizza',visibility:'PUBLIC',maxMembers:null,parentId:null,storeId:null};
 const clock=t.mock.method(Date,'now',()=>ms(at('22:30:00')));
 await assert.rejects(runAction(db,'test',{action:'create',data:{...data,deadlineAt:at('00:01:00','2026-12-18')}}),e=>e instanceof CommunityError&&e.status===400);
 clock.mock.mockImplementation(()=>ms(at('04:00:00')));
 await assert.rejects(runAction(db,'test',{action:'create',data:{...data,deadlineAt:at('05:30:00')}}),e=>e instanceof CommunityError&&e.status===400);
 clock.mock.mockImplementation(()=>ms(at('10:00:00')));
 await assert.rejects(runAction(db,'test',{action:'create',data:{...data,deadlineAt:at('14:01:00')}}),e=>e instanceof CommunityError&&e.status===400);
});
test('UI uses time options, compact cluster count, and authenticated header flag',()=>{
 const ui=readFileSync('features/communities/client.tsx','utf8');assert.doesNotMatch(ui,/datetime-local/);assert.match(ui,/recruitmentDeadlineOptions/);
 const map=readFileSync('components/map/StoreMap.tsx','utf8').split('function storeClusterIcon(')[1].split('function peopleClusterIcon(')[0];assert.match(map,/iconSize: \[30, 30\]/);assert.doesNotMatch(map,/<img/);
 assert.match(readFileSync('app/layout.tsx','utf8'),/SiteHeader signedIn=\{!!user\}/);assert.equal((readFileSync('components/site-header.tsx','utf8').match(/!signedIn &&/g)||[]).length,2);
});
