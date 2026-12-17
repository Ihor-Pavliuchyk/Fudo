import {db} from '@/features/fudo-account/server/db';
import {effectiveStatus} from '@/features/communities/model';
export const dynamic='force-dynamic';
// Only operator-linked public, permanent dormitory records. No user coordinates or member identities.
export async function GET(){try{
  const rows=await db.fudoCommunity.findMany({where:{dormitoryKey:{not:null},kind:'PERMANENT',visibility:'PUBLIC',status:'OPEN'},select:{id:true,name:true,dormitoryKey:true,_count:{select:{members:true}},recruitments:{where:{visibility:'PUBLIC',status:'OPEN',deadlineAt:{gt:new Date()}},select:{status:true,deadlineAt:true,maxMembers:true,_count:{select:{members:true}}}}}});
  return Response.json({communities:rows.map(r=>({id:r.id,name:r.name,dormitoryKey:r.dormitoryKey,memberCount:r._count.members,openCount:r.recruitments.filter(c=>effectiveStatus({...c,memberCount:c._count.members})==='OPEN').length,href:`/communities/${r.id}`}))},{headers:{'Cache-Control':'no-store'}});
}catch{return Response.json({error:'Спільноти гуртожитків недоступні.'},{status:503});}}
