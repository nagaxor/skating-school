import { db } from "@/lib/db";
import { getAuthContext, assertSameOrigin, visibleClubIds, requirePermission } from "@/lib/access";
import { json } from "@/lib/auth";
import { scheduleCreateSchema, idSchema } from "@/lib/validation";
import { audit } from "@/lib/security";

export async function GET(){
  const ctx=await getAuthContext(); { const denied = requirePermission(ctx, "schedules.read"); if (denied) return denied; }
  const clubIds=await visibleClubIds(ctx); const where= clubIds===null ? {} : {clubId:{in:clubIds}};
  const schedules=await db.schedule.findMany({where,include:{club:{select:{name:true}},instructor:{include:{user:{select:{name:true}}}}},orderBy:[{day:'asc'},{time:'asc'}]});
  // Schedules change rarely; cache privately for 1 min, serve stale for 10.
  return json(schedules.map(s=>({id:s.id,day:s.day,time:s.time,program:s.program,club:s.club.name,clubId:s.clubId,instructor:s.instructor.user.name,instructorId:s.instructorId})),200,{"Cache-Control":"private, max-age=60, stale-while-revalidate=600"});
}

export async function POST(request){
  if(!assertSameOrigin(request)) return json({error:'Invalid origin'},403);
  const ctx=await getAuthContext(); { const denied = requirePermission(ctx, "schedules.create"); if (denied) return denied; }
  const parsed=scheduleCreateSchema.safeParse(await request.json().catch(() => null)); if(!parsed.success) return json({error:'Invalid schedule',details:parsed.error.flatten().fieldErrors},400);
  const d=parsed.data;
  const clubIds=await visibleClubIds(ctx); // null = every branch (admin)
  if(clubIds!==null && !clubIds.includes(d.clubId)) return json({error:'You can only add slots to your own branch'},403);
  const instructor=await db.instructor.findUnique({where:{id:d.instructorId},select:{clubId:true}}); if(!instructor || instructor.clubId!==d.clubId) return json({error:'Instructor does not belong to this club'},400);
  const schedule=await db.schedule.create({data:d}); await audit({actorId:ctx.user.id,action:'schedule.create',target:schedule.id,meta:{day:d.day,time:d.time,program:d.program},request}); return json({id:schedule.id},201);
}

// Admins can delete any slot; instructors only slots in their own branch.
export async function DELETE(request){
  if(!assertSameOrigin(request)) return json({error:'Invalid origin'},403);
  const ctx=await getAuthContext(); { const denied = requirePermission(ctx, "schedules.delete"); if (denied) return denied; }
  const id=new URL(request.url).searchParams.get('id');
  if(!idSchema.safeParse(id).success) return json({error:'Invalid id'},400);
  const clubIds=await visibleClubIds(ctx);
  const slot=await db.schedule.findFirst({where:{id,...(clubIds===null?{}:{clubId:{in:clubIds}})}});
  if(!slot) return json({error:'Not found'},404);
  await db.schedule.delete({where:{id}});
  await audit({actorId:ctx.user.id,action:'schedule.delete',target:id,meta:{day:slot.day,time:slot.time,program:slot.program},request});
  return json({success:true});
}
