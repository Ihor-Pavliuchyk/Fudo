import {db} from '@/features/fudo-account/server/db';
import {getFudoUser} from '@/features/fudo-account/server/current-user';
import {CommunityError,communityDetail} from '@/features/communities/service';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{
  const {id}=await params;const user=await getFudoUser();return Response.json({userId:user?.id??null,community:await communityDetail(db,id,user?.id??null)},{headers:{'Cache-Control':'private, no-store'}});
}catch(e){return Response.json({error:e instanceof CommunityError?e.message:'Не вдалося завантажити спільноту.'},{status:e instanceof CommunityError?e.status:503,headers:{'Cache-Control':'private, no-store'}});}}
