import { z } from 'zod';
import { validTransfer, type CatalogTransfer } from '../features/catalog/model.ts';

const id = z.string().min(1).max(160);
const money = z.number().int().nonnegative().max(1_000_000_000);
const date = z.iso.datetime();
const group = z.object({
  id, organizerId:id, shopName:id, pickupPoint:id, deadlineAt:date,
  status:z.enum(['collecting','awaiting_pickup','picked_up','completed','cancelled']),
  organizerCreditKop:money,
  members:z.array(z.object({id,name:id,joinedAt:date})).min(1).max(8),
  lines:z.array(z.object({id,memberId:id,productId:id,title:z.string().max(500),
    priceKop:money,oldPriceKop:money.optional(),quantity:z.number().int().positive()})).max(1000),
  payments:z.array(z.object({id,memberId:id,amountKop:money,status:z.enum(['paid','refunded']),
    createdAt:date,refundedAt:date.optional()})).max(8),
  history:z.array(z.object({at:date,text:z.string().max(1000)})).max(2000)
}).refine(g=>g.members.some(m=>m.id===g.organizerId) &&
  [...g.lines,...g.payments].every(l=>g.members.some(m=>m.id===l.memberId)));

export const orderKey='fudo:group-order:week1';
const favorites=z.array(id).max(3000);
export const changes=z.object({
  [orderKey]:group.nullable().optional(),
  'fudo:catalog:cart:v2':z.record(z.string().regex(/^[a-z0-9-]{1,160}$/),z.number().int().min(1).max(5)).optional(),
  'fudo:catalog:handoff:v1':z.custom<CatalogTransfer>(v=>validTransfer(v)).nullable().optional(),
  'fudo:catalog:favorites:v2':favorites.optional(),
  'fudo:published:cart:v1':z.record(z.string().regex(/^[a-z0-9]+-real-[a-z0-9-]{1,100}$/),z.number().int().min(1).max(99)).optional(),
  'fudo:published:favorites:v1':favorites.optional(),
  'fudo-home-favorites':favorites.optional(),
  'fudo-home-reviews-v1':z.array(z.object({id,name:z.string().min(2).max(40),
    text:z.string().min(8).max(500),rating:z.number().int().min(1).max(5)})).max(300).optional()
}).strict();
export const update=z.object({owner:id,version:z.number().int().nonnegative(),changes});
