import {createClient,getSessionUser,isCrossOrigin} from '@/lib/supabase/server';
import {toWalk,type WalkRow} from '@/lib/walks';
import {withWalkParticipants} from '@/lib/walk-participants';
// Temporary tool, switched on per account in Supabase only (public.temporary_walk_combine_access).
// The database function checks the same list again, so this only shows/hides the tool early.
async function enabled(db:Awaited<ReturnType<typeof createClient>>){const {data,error}=await db.rpc('can_combine_walks');return !error&&data===true;}
export async function GET(){
 const db=await createClient(),user=await getSessionUser(db);
 return Response.json({available:!!user&&await enabled(db)},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:Request){
 if(isCrossOrigin(request))return new Response('Forbidden',{status:403});
 const db=await createClient(),user=await getSessionUser(db);
 if(!user)return Response.json({error:'Sign in required.'},{status:401});
 if(!await enabled(db))return Response.json({error:'This temporary tool is not enabled for your account.'},{status:403});
 let body;try{body=await request.json()}catch{return Response.json({error:'Choose two walks.'},{status:400})}
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!body||typeof body.targetId!=='string'||typeof body.sourceId!=='string'||!uuid.test(body.targetId)||!uuid.test(body.sourceId)||body.targetId===body.sourceId)return Response.json({error:'Choose two different walks.'},{status:400});
 const {data,error}=await db.rpc('combine_owned_walks',{target_id:body.targetId,source_id:body.sourceId}).single();
 if(error){const conflict=error.code==='22023';return Response.json({error:conflict?error.message:error.code==='42501'?'Only two finished walks that you created can be combined.':'The walks could not be combined. Please try again.'},{status:conflict?409:error.code==='42501'?403:503})}
 if(!data)return Response.json({error:'The walks could not be combined.'},{status:503});
 const [walk]=await withWalkParticipants(db,[toWalk(data as WalkRow,user.id)],user.id);
 return Response.json({walk},{headers:{'Cache-Control':'no-store'}});
}
