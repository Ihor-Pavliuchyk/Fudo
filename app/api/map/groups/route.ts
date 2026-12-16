import {randomBytes} from 'node:crypto';
import {z} from 'zod';
import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';
import {isRateLimited,rateKey} from '@/features/fudo-account/server/security';

const fail=(error:string,status=400)=>Response.json({error},{status});
const login=()=>fail('Увійдіть в акаунт.',401);
const input=z.union([
  z.object({name:z.string().trim().min(2).max(36)}).strict(),
  z.object({inviteCode:z.string().trim().toUpperCase().regex(/^[A-F0-9]{12}$/)}).strict()
]);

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

export async function POST(req:Request){
  const user=await getFudoUser();
  if(!user)return login();
  if(!req.headers.get('content-type')?.startsWith('application/json'))return fail('Потрібен JSON.',415);
  if(await isRateLimited(rateKey('map-group',user.id),30,60000))return fail('Спробуйте за хвилину.',429);
  const result=input.safeParse(await req.json().catch(()=>null));
  if(!result.success)return fail('Перевірте назву групи або код запрошення.');
  const userId=user.id;
  const data=result.data;
  const select={id:true,name:true,inviteCode:true};
  if('name' in data){
    const group=await db.fudoMapGroup.create({data:{
      ownerId:userId,name:data.name,inviteCode:randomBytes(6).toString('hex').toUpperCase(),
      members:{create:{userId}}
    },select});
    return Response.json({group},{status:201});
  }
  const group=await db.fudoMapGroup.findUnique({where:{inviteCode:data.inviteCode},select});
  if(!group)return fail('Такої групи немає. Перевірте код.',404);
  const key={groupId:group.id,userId};
  await db.fudoMapMember.upsert({where:{groupId_userId:key},create:key,update:{}});
  return Response.json({group});
}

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
