import {createClient,getSessionUser,isCrossOrigin} from '@/lib/supabase/server';
const uuid=(id:unknown):id is string=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const validSheet=(id:unknown):id is string=>id==='room'||id==='contributors'||uuid(id);
const missing=(error:{code?:string}|null)=>!!error&&['42P01','PGRST205'].includes(error.code??'');
export async function GET(){
 const db=await createClient(),user=await getSessionUser(db);if(!user)return Response.json({error:'Sign in to view paper walks.'},{status:401});
 const {data,error}=await db.from('correspondence_paper_walks').select('sheet_id,walk_id').limit(1000);
 if(error&&!missing(error))return Response.json({error:'Paper walks could not be loaded.'},{status:503});
 return Response.json({links:Object.fromEntries((data??[]).filter(row=>validSheet(row.sheet_id)).map(row=>[row.sheet_id,row.walk_id??''])),available:!error},{headers:{'Cache-Control':'no-store'}});
}
export async function PUT(request:Request){
 if(isCrossOrigin(request))return new Response('Forbidden',{status:403});
 const db=await createClient(),user=await getSessionUser(db);if(!user)return Response.json({error:'Sign in to assign papers to walks.'},{status:401});
 let body;try{body=await request.json()}catch{return Response.json({error:'Choose a paper and walk.'},{status:400})}
 const id=typeof body?.paperId==='string'?body.paperId.toLowerCase():body?.paperId,walkId=typeof body?.walkId==='string'?body.walkId.toLowerCase():body?.walkId;
 if(!validSheet(id)||walkId!==''&&!uuid(walkId))return Response.json({error:'Choose a paper and a valid walk.'},{status:400});
 if(id!=='room'&&id!=='contributors'){const {data,error}=await db.from('correspondence_papers').select('id').eq('id',id).maybeSingle();if(error)return Response.json({error:'This paper could not be checked.'},{status:503});if(!data)return Response.json({error:'Paper not found or no longer accessible.'},{status:404})}
 if(walkId){const {data,error}=await db.from('walks').select('id').eq('id',walkId).maybeSingle();if(error)return Response.json({error:'This walk could not be checked.'},{status:503});if(!data)return Response.json({error:'Walk not found or no longer accessible.'},{status:404})}
 const {error}=await db.from('correspondence_paper_walks').upsert({sheet_id:id,walk_id:walkId||null},{onConflict:'sheet_id'});
 if(error)return Response.json({error:missing(error)?'Assigning papers to walks needs Philipp’s one-time setup.':'The walk could not be assigned. Please try again.'},{status:503});
 return Response.json({walkId},{headers:{'Cache-Control':'no-store'}});
}
