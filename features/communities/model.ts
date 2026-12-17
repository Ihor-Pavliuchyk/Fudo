import { z } from 'zod';

export const categories = ['Друзі','Студенти','Гуртожиток','Організація','Вечірні знижки','Інше'] as const;
export const avatars = ['users','building','graduation','pizza','croissant','salad','basket'] as const;
export const storeIds = ['silpo','atb','auchan','rukavychka','blyzenko','simi'] as const;
const id = z.string().min(1).max(100);
const fields = {
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(600),
  category: z.enum(categories),
  avatar: z.enum(avatars),
  visibility: z.enum(['PUBLIC','PRIVATE']),
  maxMembers: z.number().int().min(2).max(1000).nullable(),
};
const common = z.object(fields).strict();
const deadline = z.iso.datetime({offset:true});
export const createSchema = z.discriminatedUnion('kind',[
  common.extend({kind:z.literal('PERMANENT'),allowMemberRecruitments:z.boolean()}).strict(),
  common.extend({kind:z.literal('TEMPORARY'),deadlineAt:deadline,storeId:z.enum(storeIds).nullable(),parentId:id.nullable()}).strict(),
]);
export const actionSchema = z.discriminatedUnion('action',[
  z.object({action:z.literal('create'),data:createSchema}).strict(),
  z.object({action:z.literal('join'),id}).strict(),
  z.object({action:z.literal('leave'),id}).strict(),
  z.object({action:z.literal('invite'),id}).strict(),
  z.object({action:z.literal('redeem'),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict(),
  z.object({action:z.literal('edit'),id,data:common.extend({allowMemberRecruitments:z.boolean().optional()}).strict()}).strict(),
  z.object({action:z.literal('role'),id,userId:id,role:z.enum(['ADMIN','MEMBER'])}).strict(),
  z.object({action:z.literal('remove'),id,userId:id}).strict(),
  z.object({action:z.literal('transfer'),id,userId:id}).strict(),
  z.object({action:z.literal('status'),id,status:z.enum(['LOCKED','CANCELLED','ARCHIVED'])}).strict(),
]);
export type Action=z.infer<typeof actionSchema>;
export type CreateInput=z.infer<typeof createSchema>;
export type Role='OWNER'|'ADMIN'|'MEMBER';
export type Status='OPEN'|'LOCKED'|'CANCELLED'|'ARCHIVED';
export type EffectiveStatus=Status|'FULL';
export type Kind='PERMANENT'|'TEMPORARY';
export type Visibility='PUBLIC'|'PRIVATE';
export function effectiveStatus(row:{status:Status;deadlineAt:Date|string|null;maxMembers:number|null;memberCount:number},now=Date.now()):EffectiveStatus {
  if(row.status!=='OPEN')return row.status;
  if(row.deadlineAt && new Date(row.deadlineAt).getTime()<=now)return 'LOCKED';
  if(row.maxMembers!==null&&row.memberCount>=row.maxMembers)return 'FULL';
  return 'OPEN';
}
export const canManage=(role:Role|null)=>role==='OWNER'||role==='ADMIN';
export const canRecruit=(role:Role|null,allow:boolean)=>!!role&&(canManage(role)||allow);
export const statusLabels:Record<EffectiveStatus,string>={OPEN:'Відкрито',FULL:'Заповнено',LOCKED:'Набір закрито',CANCELLED:'Скасовано',ARCHIVED:'Архів'};
export type Summary={id:string;name:string;description:string;category:string;avatar:string;kind:Kind;visibility:Visibility;status:Status;effectiveStatus:EffectiveStatus;ownerName:string;parentId:string|null;parentName:string|null;storeId:string|null;deadlineAt:string|null;maxMembers:number|null;memberCount:number;myRole:Role|null;openCount:number;allowMemberRecruitments:boolean;createdAt:string;archivedAt:string|null;canJoin:boolean};
export type Detail=Summary&{members:{id:string;name:string;role:Role}[];recruitments:Summary[]};
