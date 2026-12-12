import crypto from "node:crypto";
import { db } from "@/lib/db";
import { getAuthContext, assertSameOrigin, studentScope, requirePermission } from "@/lib/access";
import { json } from "@/lib/auth";
import { paymentCreateSchema } from "@/lib/validation";
import { audit, intParam } from "@/lib/security";


export async function GET(request) {
  const ctx=await getAuthContext(); { const denied = requirePermission(ctx, "payments.read"); if (denied) return denied; }
  const sp=new URL(request.url).searchParams;
  const studentId=sp.get('studentId');
  const months=intParam(sp.get('months'),0,0,120);
  const limit=intParam(sp.get('limit'),100,1,500);
  // Scope first; a studentId filter can only narrow it, never widen it.
  const where={student:studentScope(ctx)};
  if (studentId) where.studentId=String(studentId);
  if (months>0){const since=new Date();since.setMonth(since.getMonth()-months);since.setDate(1);since.setHours(0,0,0,0);where.date={gte:since};}
  const payments=await db.payment.findMany({
    where,
    select:{id:true,studentId:true,amount:true,method:true,type:true,month:true,receiptNo:true,date:true,
      student:{select:{guardian:true,program:true,user:{select:{name:true,phone:true}},club:{select:{name:true}}}}},
    orderBy:{date:'desc'},take:limit});
  return json(payments.map(p=>({id:p.id,studentId:p.studentId,studentName:p.student.user.name,studentPhone:p.student.user.phone,club:p.student.club?.name||'',program:p.student.program,guardian:p.student.guardian,amount:p.amount,method:p.method,type:p.type,month:p.month,receiptNo:p.receiptNo,date:p.date.toISOString().slice(0,10)})));
}

export async function POST(request) {
  if(!assertSameOrigin(request)) return json({error:'Invalid origin'},403);
  const ctx=await getAuthContext(); { const denied = requirePermission(ctx, "payments.create"); if (denied) return denied; }
  const parsed=paymentCreateSchema.safeParse(await request.json().catch(() => null)); if(!parsed.success) return json({error:'Invalid payment data',details:parsed.error.flatten().fieldErrors},400);
  const d=parsed.data;
  // Scoped lookup: a student outside the caller's branch looks exactly like a missing one (404).
  const student=await db.student.findFirst({where:{id:d.studentId,...studentScope(ctx)},include:{user:{select:{name:true}}}});
  if(!student) return json({error:'Student not found'},404);
  for(let attempt=0;attempt<3;attempt++){
    const receiptNo=`OSS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    try {
      const p=await db.payment.create({data:{studentId:d.studentId,amount:d.amount,method:d.method,type:d.type,month:d.month,receiptNo}});
      await audit({actorId:ctx.user.id,action:'payment.create',target:p.id,meta:{receiptNo,amount:d.amount,method:d.method,type:d.type,month:d.month,student:student.user.name},request});
      return json({id:p.id,receiptNo},201);
    } catch(err){ if(err.code!=='P2002') {console.error(err);return json({error:'Failed to record payment'},500);} }
  }
  return json({error:'Could not generate a unique receipt number'},500);
}
