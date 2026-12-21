import {createHash} from "node:crypto";
import {parse} from "cookie";
import {and,eq,gt} from "drizzle-orm";
import {TRPCError} from "@trpc/server";
import {z} from "zod";
import {marketingLeads as leads,marketingLeadActivities as events} from "../drizzle/schema";
import {getDb} from "./db";
import {publicProcedure} from "./_core/trpc";
import type {TrpcContext} from "./_core/context";
import {consumeRateLimit,rateLimitKey} from "./rateLimit";

const ttl=2*60*60*1000;
const key=(token:string)=>createHash("sha256").update(token).digest("hex");
async function session(ctx:TrpcContext){
 const token=parse(ctx.req.headers.cookie||"").dcInquiry;
 if(!token)return null;
 const db=await getDb();
 if(!db)throw new TRPCError({code:"SERVICE_UNAVAILABLE"});
 const [event]=await db.select().from(events).where(and(eq(events.sourceRecordType,"concierge_intake"),eq(events.sourceRecordId,key(token)),gt(events.createdAt,new Date(Date.now()-ttl)))).limit(1);
 return event||null;
}
function sameSite(ctx:TrpcContext){
 const origin=ctx.req.headers.origin;
 if(!origin || new URL(origin).host!==ctx.req.headers.host)throw new TRPCError({code:"FORBIDDEN"});
}
export const inquiryStatus=publicProcedure.query(async({ctx})=>Boolean(await session(ctx)));
export const intake=publicProcedure.input(z.object({
 token:z.string().uuid(),name:z.string().trim().min(2).max(160),email:z.string().trim().email().max(254),
 phone:z.string().trim().regex(/^(?:[+() 0-9.-]{7,30})?$/).refine(v=>!v||v.replace(/\D/g,"").length>=7),
 topic:z.enum(["Vehicle options","Rent to Own","TrustScore","Credit Builder","Rates","Appointment","Other"]),
 consent:z.literal(true),source:z.string().max(100).regex(/^\/[a-zA-Z0-9/-]*$/)
})).mutation(async({ctx,input:i})=>{
 sameSite(ctx);
 if(!consumeRateLimit({key:rateLimitKey(ctx.req,"dc-intake","guest"),limit:8,windowMs:900000}).allowed)throw new TRPCError({code:"TOO_MANY_REQUESTS"});
 const db=await getDb();
 if(!db)throw new TRPCError({code:"SERVICE_UNAVAILABLE"});
 const id=key(i.token);
 await db.transaction(async tx=>{
 const [prior]=await tx.select().from(events).where(and(eq(events.sourceRecordType,"concierge_intake"),eq(events.sourceRecordId,id))).limit(1).for("update");
 if(prior)return;
 const email=i.email.toLowerCase();
 const [lead]=await tx.insert(leads).values({contactName:i.name,contactEmail:email,normalizedEmail:email,contactPhone:i.phone||null,normalizedPhone:i.phone.replace(/\D/g,"")||null,interest:"AI Concierge · "+i.topic,contactConsentStatus:"not_confirmed",linkedUserId:ctx.user?.email?.toLowerCase()===email?ctx.user.id:null});
 await tx.insert(events).values({marketingLeadId:Number(lead.insertId),eventType:"website_lead_received",sourceRecordType:"concierge_intake",sourceRecordId:id,summary:"AI Concierge · Email follow-up requested: "+i.topic,metadata:JSON.stringify({source:i.source,inquiryEmailConsent:"v1",marketing:false,sms:false,followUpDue:new Date().toISOString()})});
 });
 ctx.res.cookie("dcInquiry",i.token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:ttl});
 return true;
});
export const gatedGuide=publicProcedure.use(async({ctx,next,path})=>{
 sameSite(ctx);
 const event=await session(ctx);
 if(!event)throw new TRPCError({code:"UNAUTHORIZED",message:"Please complete Concierge intake first."});
 const result=await next();
 if(result.ok&&path.endsWith("publicGuide")){
 const db=await getDb();
 if(!db)throw new TRPCError({code:"SERVICE_UNAVAILABLE"});
 await db.insert(events).values({marketingLeadId:event.marketingLeadId,eventType:"website_lead_received",sourceRecordType:"concierge_reply",sourceRecordId:event.sourceRecordId,summary:"AI Concierge · Guidance provided",metadata:JSON.stringify({policy:"purpose-v1",source:(result.data as any)?.source})});
 }
 return result;
});
