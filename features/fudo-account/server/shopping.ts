'use server';

import { db } from './db';
import { getFudoUser } from './current-user';
import { update, orderKey } from '@/lib/storage-schema';

export async function saveShopping(input: unknown) {
  const user = await getFudoUser();
  if (!user) return 'session';
  if (JSON.stringify(input ?? null).length > 450000) return 'invalid';
  const parsed = update.safeParse(input);
  if (!parsed.success) return 'invalid';
  const {owner, version, changes} = parsed.data;
  if (owner !== user.id) return 'session';
  const userId=user.id;
  return db.$transaction(async tx=>{
    const current=await tx.fudoShoppingState.upsert({
      where:{userId}, create:{userId}, update:{}
    });
    if(current.version!==version) return 'conflict';
    const data={...(current.data as Record<string,unknown>),...changes};
    const result=await tx.fudoShoppingState.updateMany({
      where:{userId,version},data:{data:JSON.parse(JSON.stringify(data)),version:{increment:1}}
    });
    if(!result.count) return 'conflict';
    // Private simulation snapshots only. These cannot trigger settlement or inventory changes.
    const order=changes[orderKey];
    if(order){
      const orderId=order.id;
      const values={status:order.status,snapshot:JSON.parse(JSON.stringify(order))};
      await tx.fudoGroupOrder.upsert({
        where:{userId_orderId:{userId,orderId}},
        create:{userId,orderId,...values},update:values
      });
    }
    return 'ok';
  });
}
