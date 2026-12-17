import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';

// Existing users may clear legacy presence; creating new presence is disabled.
export async function POST(){return Response.json({error:'Поширення геолокації вимкнено.'},{status:410});}
export async function DELETE(){
  const user=await getFudoUser();
  if(!user)return Response.json({error:'Увійдіть в акаунт.'},{status:401});
  await db.fudoMapMember.updateMany({where:{userId:user.id},data:{lat:null,lng:null,expiresAt:null}});
  return Response.json({ok:true});
}
