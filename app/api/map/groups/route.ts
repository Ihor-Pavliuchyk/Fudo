import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';

const fail=(error:string,status=400)=>Response.json({error},{status});
const login=()=>fail('Увійдіть в акаунт.',401);
export async function GET(){
  const user=await getFudoUser();
  if(!user)return login();
  const rows=await db.fudoMapGroup.findMany({
    where:{members:{some:{userId:user.id}}},
    include:{_count:{select:{members:true}}},orderBy:{id:'desc'}
  });
  return Response.json({groups:rows.map(g=>({
    id:g.id,name:g.name,inviteCode:g.inviteCode,memberCount:g._count.members,isOwner:g.ownerId===user.id
  }))},{headers:{'Cache-Control':'private, no-store'}});
}

export async function POST(){return fail('Створюйте групи в розділі «Спільноти».',410);}

export async function DELETE(req:Request){
  const user=await getFudoUser();
  if(!user)return login();
  const groupId=new URL(req.url).searchParams.get('groupId');
  if(!groupId)return fail('Виберіть групу.');
  const removed=await db.$transaction(async tx=>{
    const deleted=await tx.fudoMapGroup.deleteMany({where:{id:groupId,ownerId:user.id}});
    if(deleted.count)return true;
    return !!(await tx.fudoMapMember.deleteMany({where:{groupId,userId:user.id}})).count;
  });
  return removed?Response.json({ok:true}):fail('Групу не знайдено.',404);
}
