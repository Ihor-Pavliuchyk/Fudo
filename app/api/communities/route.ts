import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';
import {actionSchema} from '@/features/communities/model';
import {CommunityError,listCommunities,runAction} from '@/features/communities/service';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const error=(e:unknown)=>{if(e instanceof CommunityError)return reply({error:e.message},e.status);console.error('Communities request failed',e instanceof Error?e.name:'unknown');return reply({error:'Не вдалося виконати запит. Перевірте з’єднання з базою.'},503);};
export async function GET(){try{const user=await getFudoUser();return reply({userId:user?.id??null,communities:await listCommunities(db,user?.id??null)});}catch(e){return error(e);}}
export async function POST(req:Request){try{
  if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Потрібен JSON.'},415);
  const origin=req.headers.get('origin');if(origin&&new URL(origin).host!==req.headers.get('host'))return reply({error:'Недозволене джерело запиту.'},403);
  const user=await getFudoUser();if(!user)return reply({error:'Спочатку увійдіть в акаунт.'},401);
  const raw=await req.text();if(raw.length>12000)return reply({error:'Запит завеликий.'},413);
  const parsed=actionSchema.safeParse(JSON.parse(raw));if(!parsed.success)return reply({error:'Перевірте введені дані.'},400);
  return reply(await runAction(db,user.id,parsed.data),parsed.data.action==='create'?201:200);
}catch(e){if(e instanceof SyntaxError)return reply({error:'Некоректний JSON.'},400);return error(e);}}
