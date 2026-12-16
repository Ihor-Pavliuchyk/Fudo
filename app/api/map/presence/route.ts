import {z} from 'zod';
import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';

const input=z.object({
  latitude:z.number().min(-90).max(90),
  longitude:z.number().min(-180).max(180),
  consent:z.literal(true)
});
const login=()=>Response.json({error:'Увійдіть в акаунт.'},{status:401});

export async function POST(req:Request){
  const user=await getFudoUser();
  if(!user)return login();
  if(!req.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({error:'Потрібен JSON.'},{status:415});
  const parsed=input.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return Response.json({error:'Потрібні згода та коректні координати.'},{status:400});
  const {latitude,longitude}=parsed.data;
  const result=await db.fudoMapMember.updateMany({where:{userId:user.id},data:{
    lat:Math.round(latitude*100)/100,lng:Math.round(longitude*100)/100,
    expiresAt:new Date(Date.now()+900000)
  }});
  if(!result.count)return Response.json({error:'Спочатку приєднайтеся до групи.'},{status:403});
  return Response.json({ok:true});
}

export async function DELETE(){
  const user=await getFudoUser();
  if(!user)return login();
  await db.fudoMapMember.updateMany({where:{userId:user.id},data:{lat:null,lng:null,expiresAt:null}});
  return Response.json({ok:true});
}
