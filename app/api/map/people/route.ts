import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';

type Person={id:string;displayName:string;lat:number;lng:number;expiresAt:Date;groups:string[];color:string};

export async function GET(){
  const user=await getFudoUser();
  if(!user)return Response.json({error:'Увійдіть в акаунт.'},{status:401});
  const now=new Date();
  await db.fudoMapMember.updateMany({where:{expiresAt:{lte:now}},data:{lat:null,lng:null,expiresAt:null}});
  const rows=await db.fudoMapMember.findMany({
    where:{expiresAt:{gt:now},group:{members:{some:{userId:user.id,expiresAt:{gt:now}}}}},
    select:{userId:true,lat:true,lng:true,expiresAt:true,user:{select:{name:true}},group:{select:{name:true}}}
  });
  const people=new Map<string,Person>();
  for(const r of rows){
    if(r.lat===null||r.lng===null||!r.expiresAt)continue;
    const entry=people.get(r.userId);
    if(entry)entry.groups.push(r.group.name);
    else people.set(r.userId,{id:r.userId,displayName:r.user.name,lat:r.lat,lng:r.lng,
      expiresAt:r.expiresAt,groups:[r.group.name],color:r.userId===user.id?'#116346':'#6351b6'});
  }
  return Response.json({sharing:people.has(user.id),people:[...people.values()]},
    {headers:{'Cache-Control':'private, no-store'}});
}

