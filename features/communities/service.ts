import {createHash,randomBytes} from 'node:crypto';
import { recruitmentDeadlineError } from './recruitment-time.ts';
import type { PrismaClient, Prisma } from '../../generated/prisma/client.ts';
import { effectiveStatus, canManage, canRecruit, type Action, type Summary, type Detail, type Role } from './model.ts';

type Tx=Prisma.TransactionClient;
export class CommunityError extends Error { readonly status:number; constructor(status:number,message:string){super(message);this.status=status;} }
const fail=(status:number,message:string):never=>{throw new CommunityError(status,message);};
const notFound=()=>fail(404,'Об’єднання не знайдено або доступ обмежено.');
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
const include={owner:{select:{name:true}},parent:{select:{id:true,name:true,visibility:true,status:true}},members:{select:{userId:true,role:true}},_count:{select:{members:true}}} satisfies Prisma.FudoCommunityInclude;
type Row=Prisma.FudoCommunityGetPayload<{include:typeof include}>;
const roleOf=(r:Row,userId:string|null):Role|null=>r.members.find(m=>m.userId===userId)?.role??null;
const current=(r:Row)=>effectiveStatus({...r,memberCount:r._count.members});
function visibilityFilter(userId:string|null):Prisma.FudoCommunityWhereInput {
  const member:Prisma.FudoCommunityWhereInput=userId?{members:{some:{userId}}}:{id:{in:[]}};
  return {AND:[{OR:[{visibility:'PUBLIC'},member]},{OR:[{parentId:null},{parent:{is:{visibility:'PUBLIC'}}},{parent:{is:member}}]},{OR:[{status:{in:['OPEN','LOCKED']}},member,{parent:{is:member}}]}]};
}
async function getRow(tx:Tx,id:string){return tx.fudoCommunity.findUnique({where:{id},include});}
async function visibleRow(tx:Tx,id:string,userId:string|null){
  const row=await tx.fudoCommunity.findFirst({where:{id,...visibilityFilter(userId)},include});
  if(!row)return notFound();return row;
}
async function summarize(tx:Tx,r:Row,userId:string|null):Promise<Summary>{
  const myRole=roleOf(r,userId), state=current(r);
  const parentMember=(!r.parentId||!!(userId&&await tx.fudoCommunityMember.findUnique({where:{communityId_userId:{communityId:r.parentId,userId}}})));
  const candidates=r.kind==='PERMANENT'&&r.status==='OPEN'?await tx.fudoCommunity.findMany({where:{parentId:r.id,status:'OPEN',deadlineAt:{gt:new Date()},...visibilityFilter(userId)},select:{status:true,deadlineAt:true,maxMembers:true,_count:{select:{members:true}}}}):[];
  const openCount=candidates.filter(c=>effectiveStatus({...c,memberCount:c._count.members})==='OPEN').length;
  return {id:r.id,name:r.name,description:r.description,category:r.category,avatar:r.avatar,kind:r.kind,visibility:r.visibility,status:r.status,effectiveStatus:state,ownerName:r.owner.name,parentId:r.parentId,parentName:r.parent?.name??null,storeId:r.storeId,deadlineAt:r.deadlineAt?.toISOString()??null,maxMembers:r.maxMembers,memberCount:r._count.members,myRole,openCount,allowMemberRecruitments:r.allowMemberRecruitments,createdAt:r.createdAt.toISOString(),archivedAt:r.archivedAt?.toISOString()??null,canJoin:!!userId&&!myRole&&state==='OPEN'&&r.visibility==='PUBLIC'&&parentMember&&(!r.parent||r.parent.status==='OPEN')};
}
export async function listCommunities(db:PrismaClient,userId:string|null):Promise<Summary[]>{
  const rows=await db.fudoCommunity.findMany({where:{...visibilityFilter(userId),OR:[{status:{in:['OPEN','LOCKED']}},...(userId?[{members:{some:{userId}}}]:[])]},include,orderBy:[{createdAt:'desc'},{id:'desc'}],take:200});
  return Promise.all(rows.map(r=>summarize(db,r,userId)));
}
export async function communityDetail(db:PrismaClient,id:string,userId:string|null):Promise<Detail>{
  const r=await visibleRow(db,id,userId);const summary=await summarize(db,r,userId);
  const members=summary.myRole?await db.fudoCommunityMember.findMany({where:{communityId:id},select:{userId:true,role:true,user:{select:{name:true}}},orderBy:{joinedAt:'asc'}}):[];
  const children=r.kind==='PERMANENT'?await db.fudoCommunity.findMany({where:{parentId:id,...visibilityFilter(userId),...(summary.myRole?{}:{status:'OPEN',deadlineAt:{gt:new Date()}})},include,orderBy:{createdAt:'desc'},take:100}):[];
  return {...summary,members:members.map(m=>({id:m.userId,name:m.user.name,role:m.role})),recruitments:await Promise.all(children.map(c=>summarize(db,c,userId)))};
}
// Serializable transactions protect capacity checks, invitations, roles and parent/child membership.
export async function runAction(db:PrismaClient,userId:string,action:Action):Promise<{id:string;token?:string;expiresAt?:string}> {
  for(let attempt=0;attempt<5;attempt++){
    try{return await db.$transaction(tx=>mutate(tx,userId,action),{isolationLevel:'Serializable'});}
    catch(e){if((e as {code?:string}).code==='P2034'||((e as {code?:string}).code==='P2002'&&['join','redeem'].includes(action.action))){if(attempt<4)continue;fail(409,'Дані змінилися. Повторіть дію.');}throw e;}
  }
  return fail(409,'Повторіть дію.');
}
async function join(tx:Tx,r:Row,userId:string,invited=false){
  if(roleOf(r,userId))return;
  if(r.visibility==='PRIVATE'&&!invited)notFound();
  if(current(r)!=='OPEN')fail(409,'Набір закрито або місць більше немає.');
  if(r.parentId){const parent=await getRow(tx,r.parentId);if(!parent||parent.status!=='OPEN'||!roleOf(parent,userId))fail(403,'Спочатку приєднайтеся до постійної спільноти.');}
  await tx.fudoCommunityMember.create({data:{communityId:r.id,userId}});
}
async function ensureNoChildMembership(tx:Tx,r:Row,userId:string){
  if(r.kind==='PERMANENT'&&await tx.fudoCommunityMember.count({where:{userId,community:{parentId:r.id,status:{in:['OPEN','LOCKED']}}}}))fail(409,'Спочатку вийдіть з активних наборів або закрийте їх.');
}
async function mutate(tx:Tx,userId:string,a:Action):Promise<{id:string;token?:string;expiresAt?:string}>{
  if(a.action==='create'){
    const d=a.data;let parentId:string|null=null;
    if(d.kind==='TEMPORARY'){
      const deadlineError=recruitmentDeadlineError(d.deadlineAt);
      if(deadlineError)fail(400,deadlineError);
      if(d.parentId){const p=await visibleRow(tx,d.parentId,userId);if(p.kind!=='PERMANENT'||p.status!=='OPEN'||!canRecruit(roleOf(p,userId),p.allowMemberRecruitments))fail(403,'Створення набору недоступне.');if(p.visibility==='PRIVATE'&&d.visibility!=='PRIVATE')fail(400,'Набір приватної спільноти має бути приватним.');parentId=p.id;}
    }
    const r=await tx.fudoCommunity.create({data:{name:d.name,description:d.description,category:d.category,avatar:d.avatar,kind:d.kind,visibility:d.visibility,maxMembers:d.maxMembers,ownerId:userId,parentId,deadlineAt:d.kind==='TEMPORARY'?new Date(d.deadlineAt):null,storeId:d.kind==='TEMPORARY'?d.storeId:null,allowMemberRecruitments:d.kind==='PERMANENT'?d.allowMemberRecruitments:false,members:{create:{userId,role:'OWNER'}}},select:{id:true}});
    return r;
  }
  if(a.action==='redeem'){
    const invite=await tx.fudoCommunityInvitation.findUnique({where:{tokenHash:hash(a.token)}});
    if(!invite||invite.usedAt||invite.expiresAt<=new Date())return fail(404,'Запрошення недійсне або вже використане.');
    const r=await getRow(tx,invite.communityId);if(!r)return notFound();
    if(roleOf(r,userId))return {id:r.id};
    if(!canManage(roleOf(r,invite.creatorId)))fail(404,'Запрошення недійсне.');
    await join(tx,r,userId,true);
    const used=await tx.fudoCommunityInvitation.updateMany({where:{id:invite.id,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});
    if(!used.count)fail(409,'Запрошення вже використане.');return {id:r.id};
  }
  const r=await visibleRow(tx,a.id,userId);const role=roleOf(r,userId);
  if(a.action==='join'){await join(tx,r,userId);return {id:r.id};}
  if(!role)fail(403,'Потрібно бути учасником.');
  if(a.action==='leave'){
    if(role==='OWNER')fail(409,'Спочатку передайте право власності або архівуйте об’єднання.');
    if(r.kind==='TEMPORARY'&&current(r)==='LOCKED')fail(409,'Набір закрито. Історію учасників збережено.');
    if(r.status==='ARCHIVED'||r.status==='CANCELLED')fail(409,'Історію учасників збережено.');
    await ensureNoChildMembership(tx,r,userId);await tx.fudoCommunityMember.delete({where:{communityId_userId:{communityId:r.id,userId}}});return {id:r.id};
  }
  if(!canManage(role))fail(403,'Недостатньо прав.');
  if(r.status==='ARCHIVED'||r.status==='CANCELLED')fail(409,'Об’єднання завершено.');
  if(a.action==='invite'){
    if(current(r)!=='OPEN'||r.parent?.status&&r.parent.status!=='OPEN')fail(409,'Набір закрито або заповнено.');
    const token=randomBytes(32).toString('base64url'), expiresAt=new Date(Math.min(Date.now()+7*86400000,r.deadlineAt?.getTime()??Infinity));
    await tx.fudoCommunityInvitation.create({data:{communityId:r.id,creatorId:userId,tokenHash:hash(token),expiresAt}});return {id:r.id,token,expiresAt:expiresAt.toISOString()};
  }
  if(a.action==='remove'){
    const target=roleOf(r,a.userId);if(!target||target==='OWNER'||(role==='ADMIN'&&target==='ADMIN'))fail(403,'Не можна видалити цього учасника.');
    if(r.kind==='TEMPORARY'&&current(r)==='LOCKED')fail(409,'Набір закрито.');
    await ensureNoChildMembership(tx,r,a.userId);await tx.fudoCommunityMember.delete({where:{communityId_userId:{communityId:r.id,userId:a.userId}}});return {id:r.id};
  }
  if(role!=='OWNER')fail(403,'Доступно лише власнику.');
  if(a.action==='edit'){
    const d=a.data;if(r.kind==='TEMPORARY'&&current(r)==='LOCKED')fail(409,'Набір закрито.');
    if(d.maxMembers!==null&&d.maxMembers<r._count.members)fail(400,'Ліміт менший за кількість учасників.');
    if(r.parent?.visibility==='PRIVATE'&&d.visibility!=='PRIVATE')fail(400,'Набір приватної спільноти має бути приватним.');
    if(r.dormitoryKey&&d.visibility!=='PUBLIC')fail(400,'Офіційна спільнота гуртожитку має бути публічною.');
    await tx.fudoCommunity.update({where:{id:r.id},data:{name:d.name,description:d.description,category:d.category,avatar:d.avatar,visibility:d.visibility,maxMembers:d.maxMembers,...(r.kind==='PERMANENT'&&d.allowMemberRecruitments!==undefined?{allowMemberRecruitments:d.allowMemberRecruitments}:{})}});return {id:r.id};
  }
  if(a.action==='role'||a.action==='transfer'){
    if(r.kind==='TEMPORARY'&&current(r)==='LOCKED')fail(409,'Набір закрито.');
    const target=roleOf(r,a.userId);if(!target||target==='OWNER')fail(400,'Виберіть іншого учасника.');
    if(a.action==='role')await tx.fudoCommunityMember.update({where:{communityId_userId:{communityId:r.id,userId:a.userId}},data:{role:a.role}});
    else {await tx.fudoCommunityMember.update({where:{communityId_userId:{communityId:r.id,userId}},data:{role:'ADMIN'}});await tx.fudoCommunityMember.update({where:{communityId_userId:{communityId:r.id,userId:a.userId}},data:{role:'OWNER'}});await tx.fudoCommunity.update({where:{id:r.id},data:{ownerId:a.userId}});}
    return {id:r.id};
  }
  if(a.action==='status'){
    if(r.kind==='PERMANENT'){
      if(a.status!=='ARCHIVED')fail(400,'Для постійної спільноти доступне архівування.');
      if(await tx.fudoCommunity.count({where:{parentId:r.id,status:{in:['OPEN','LOCKED']}}}))fail(409,'Спочатку закрийте та архівуйте всі активні набори.');
    }else if(a.status==='ARCHIVED'&&current(r)!=='LOCKED')fail(409,'Спочатку закрийте набір.');
    await tx.fudoCommunity.update({where:{id:r.id},data:{status:a.status,archivedAt:a.status==='ARCHIVED'||a.status==='CANCELLED'?new Date():null}});return {id:r.id};
  }
  return fail(400,'Невідома дія.');
}
