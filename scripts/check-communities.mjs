// Run only against a disposable/approved test DB, never production.
// Requires generated Prisma client and migrated schema. Creates uniquely named fixtures and removes them.
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {PrismaPg} from '@prisma/adapter-pg';
import {PrismaClient} from '../generated/prisma/client.ts';
import {runAction,listCommunities,communityDetail,CommunityError} from '../features/communities/service.ts';
import {createSchema} from '../features/communities/model.ts';
import {recruitmentDeadlineOptions} from '../features/communities/recruitment-time.ts';
import 'dotenv/config';
const url=process.env.COMMUNITIES_TEST_DATABASE_URL;
if(!url)throw Error('Set COMMUNITIES_TEST_DATABASE_URL to an approved test database URL.');
const options=recruitmentDeadlineOptions(Date.now());
if(!options.length)throw Error('Run the live recruitment DB scenarios between 05:00 and 23:55 Kyiv time. The isolated PGlite runner uses a fixed daytime clock.');
const db=new PrismaClient({adapter:new PrismaPg({connectionString:url,max:process.env.COMMUNITIES_TEST_SERIAL==='1'?1:5})});
const prefix=`qa-communities-${randomUUID()}`;const users=[];const groups=[];
const act=(u,a)=>runAction(db,u.id,a);
const blocked=async(fn,status)=>assert.rejects(fn,e=>e instanceof CommunityError&&e.status===status);
const create=async(u,data)=>{const result=await act(u,{action:'create',data:createSchema.parse(data)});groups.push(result.id);return result.id;};
const common={name:prefix,description:'QA only',category:'Друзі',avatar:'users',visibility:'PUBLIC',maxMembers:null};
const permanent={...common,kind:'PERMANENT',allowMemberRecruitments:true};
const temporary={...common,kind:'TEMPORARY',deadlineAt:options[Math.min(11,options.length-1)].value,storeId:'silpo',parentId:null};
const ok=(name)=>console.log('PASS '+name);
try{
 for(const name of ['Owner','Member','Outsider','Other'])users.push(await db.fudoUser.create({data:{name,email:`${prefix}-${name}@example.invalid`,passwordHash:'test-fixture-not-a-login-hash'},select:{id:true,name:true}}));
 const [a,b,c,d]=users;
 const pub=await create(a,permanent),priv=await create(a,{...permanent,visibility:'PRIVATE'}),temp=await create(a,{...temporary,maxMembers:2}),secret=await create(a,{...temporary,visibility:'PRIVATE'});ok('4 kinds / visibility combinations');
 assert.ok((await listCommunities(db,b.id)).some(x=>x.id===pub));assert.ok(!(await listCommunities(db,b.id)).some(x=>x.id===priv));await blocked(()=>communityDetail(db,priv,b.id),404);await blocked(()=>act(b,{action:'join',id:priv}),404);assert.equal((await communityDetail(db,pub,null)).members.length,0);ok('public discovery and private direct/API service access');
 await act(b,{action:'join',id:pub});await act(b,{action:'join',id:pub});assert.equal((await communityDetail(db,pub,a.id)).memberCount,2);assert.ok((await communityDetail(db,pub,a.id)).members.some(x=>x.id===b.id));ok('real second account joins, repeat join idempotent');
 await blocked(()=>act(b,{action:'edit',id:pub,data:{...common,name:'No'}}),403);await blocked(()=>act(a,{action:'leave',id:pub}),409);await act(a,{action:'role',id:pub,userId:b.id,role:'ADMIN'});assert.equal((await communityDetail(db,pub,b.id)).myRole,'ADMIN');await act(a,{action:'transfer',id:pub,userId:b.id});assert.equal((await communityDetail(db,pub,b.id)).myRole,'OWNER');await act(b,{action:'transfer',id:pub,userId:a.id});ok('owner/admin rights and ownership transfer');
 const inv=await act(a,{action:'invite',id:priv});assert.ok(inv.token);const stored=await db.fudoCommunityInvitation.findFirst({where:{communityId:priv}});assert.equal(stored.tokenHash,createHash('sha256').update(inv.token).digest('hex'));assert.notEqual(stored.tokenHash,inv.token);await act(b,{action:'redeem',token:inv.token});await blocked(()=>act(c,{action:'redeem',token:inv.token}),404);assert.equal((await communityDetail(db,priv,b.id)).myRole,'MEMBER');ok('hashed single-use invitation');
 const privateInvite=await act(a,{action:'invite',id:secret});await act(c,{action:'redeem',token:privateInvite.token});assert.equal((await communityDetail(db,secret,c.id)).memberCount,2);ok('private temporary group invitation');
 await act(b,{action:'join',id:temp});await blocked(()=>act(c,{action:'join',id:temp}),409);assert.equal((await communityDetail(db,temp,a.id)).effectiveStatus,'FULL');ok('capacity enforced');
 if(process.env.COMMUNITIES_TEST_SERIAL!=='1'){const race=await create(a,{...temporary,maxMembers:2});const results=await Promise.allSettled([act(b,{action:'join',id:race}),act(c,{action:'join',id:race})]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal((await communityDetail(db,race,a.id)).memberCount,2);ok('parallel capacity contention (real PostgreSQL)');}
 await act(b,{action:'leave',id:temp});await act(c,{action:'join',id:temp});assert.equal((await communityDetail(db,temp,a.id)).memberCount,2);ok('leave frees place');
 await db.fudoCommunity.update({where:{id:temp},data:{deadlineAt:new Date(Date.now()-1000)}});await blocked(()=>act(d,{action:'join',id:temp}),409);assert.equal((await communityDetail(db,temp,a.id)).effectiveStatus,'LOCKED');await act(a,{action:'status',id:temp,status:'ARCHIVED'});assert.equal((await communityDetail(db,temp,a.id)).status,'ARCHIVED');await blocked(()=>communityDetail(db,temp,d.id),404);ok('deadline closes admission; archived history kept');
 await blocked(()=>act(a,{action:'create',data:{...temporary,deadlineAt:new Date(Date.now()-1000).toISOString()}}),400);
 const child=await create(a,{...temporary,parentId:pub});await blocked(()=>act(c,{action:'join',id:child}),403);await act(b,{action:'join',id:child});assert.equal((await communityDetail(db,pub,a.id)).openCount,1);await blocked(()=>act(b,{action:'leave',id:pub}),409);await blocked(()=>act(a,{action:'status',id:pub,status:'ARCHIVED'}),409);await act(a,{action:'status',id:child,status:'CANCELLED'});assert.equal((await communityDetail(db,pub,a.id)).openCount,0);assert.ok((await communityDetail(db,pub,a.id)).recruitments.some(x=>x.id===child&&x.status==='CANCELLED'));ok('parent recruitment, access, cancellation and history');
 const hidden=await create(a,{...temporary,parentId:priv,visibility:'PRIVATE'});await blocked(()=>communityDetail(db,hidden,c.id),404);await blocked(()=>act(a,{action:'create',data:{...temporary,parentId:priv,visibility:'PUBLIC'}}),400);ok('private parent recruitment cannot leak publicly');
 await act(a,{action:'edit',id:pub,data:{...common,name:'Updated QA',allowMemberRecruitments:false}});assert.equal((await communityDetail(db,pub,a.id)).name,'Updated QA');await act(a,{action:'role',id:pub,userId:b.id,role:'MEMBER'});await blocked(()=>act(b,{action:'create',data:{...temporary,parentId:pub}}),403);await act(b,{action:'leave',id:pub});assert.equal((await communityDetail(db,pub,a.id)).memberCount,1);await act(a,{action:'status',id:pub,status:'ARCHIVED'});ok('edit, recruitment settings, leave and archive');
 console.log('Community database scenarios passed.');
}finally{
 // Parent foreign keys are restrictive; delete children first; scope all deletions to this run.
 await db.fudoCommunity.deleteMany({where:{id:{in:groups},parentId:{not:null}}});await db.fudoCommunity.deleteMany({where:{id:{in:groups}}});await db.fudoUser.deleteMany({where:{id:{in:users.map(x=>x.id)}}});await db.$disconnect();
}
