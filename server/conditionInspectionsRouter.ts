import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { router, protectedProcedure, adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { storageGetSignedUrl, storagePut } from "./storage";
import { consumeRateLimit,rateLimitKey } from "./rateLimit";
import { vehicleTransactions, transactionSchedules, transactionDocuments, transactionEvents, vehicleConditionReports, rentalApplications, applicationConditionReports, applicationConditionPhotos } from "../drizzle/schema";
import { confirmedInventory } from "../client/src/lib/confirmedFleet";
import { readApplicationRentalPlan } from "../shared/applicationRentalPlan";
import { savedMileagePlan, estimateMileageUsage } from "../shared/rentalCheckout";
import { conditionViews, fuelLevels, missingConditionViews, isRegularInspectionOpen, type InspectionStage } from "../shared/conditionInspection";

const targetInput=z.discriminatedUnion("type",[
  z.object({type:z.literal("transaction"),reference:z.string().trim().min(8).max(32)}),
  z.object({type:z.literal("application"),applicationId:z.number().int().positive()}),
]);
type Target=z.infer<typeof targetInput>;
type User={id:number;role:string};
type DB=NonNullable<Awaited<ReturnType<typeof getDb>>>;
type Reader=Pick<DB,"select">;
const stageInput=z.enum(["pickup","return"]);
const fail=(message:string)=>new TRPCError({code:"PRECONDITION_FAILED",message});
const getDatabase=async()=>{const db=await getDb();if(!db)throw new TRPCError({code:"SERVICE_UNAVAILABLE",message:"Inspection records are temporarily unavailable."});return db;};

async function resolveTarget(db:Reader,user:User,target:Target,lock=false){
  if(target.type==="transaction"){
    const query=db.select().from(vehicleTransactions).where(and(eq(vehicleTransactions.reference,target.reference),eq(vehicleTransactions.transactionType,"rental"),user.role==="admin"?undefined:eq(vehicleTransactions.userId,user.id))).limit(1);
    const [r]=lock?await query.for("update"):await query;
    if(!r)throw new TRPCError({code:"NOT_FOUND",message:"Rental inspection not found."});
    return {type:"transaction" as const,id:r.id,userId:r.userId,reference:r.reference,vehicleId:r.vehicleId,vehicleName:r.vehicleName,status:r.status,mileage:savedMileagePlan(r.pricingSnapshot)};
  }
  const query=db.select().from(rentalApplications).where(and(eq(rentalApplications.id,target.applicationId),eq(rentalApplications.applicationType,"rent_to_own"),user.role==="admin"?undefined:eq(rentalApplications.userId,user.id))).limit(1);
  const [a]=lock?await query.for("update"):await query;
  if(!a)throw new TRPCError({code:"NOT_FOUND",message:"Rent-to-own inspection not found."});
  const snapshot=readApplicationRentalPlan(a.rentalPlanSnapshot);
  const vehicleId=snapshot?.vehicleId||a.pickupDepositVehicle||"";
  const v=confirmedInventory.find(v=>v.id===vehicleId);
  return {type:"application" as const,id:a.id,userId:a.userId,reference:"DC-RTO"+a.id,vehicleId,vehicleName:v?v.year+" "+v.make+" "+v.model+" · "+v.color:snapshot?.vehicleName||"Vehicle to be confirmed",status:a.status,signed:a.agreementStatus==="signed"&&!!a.agreementSignedDocumentKey,mileage:savedMileagePlan(a.rentalPlanSnapshot)};
}

type Resolved=Awaited<ReturnType<typeof resolveTarget>>;
async function findRegularReport(db:Reader,id:number,stage:InspectionStage){
  return (await db.select().from(vehicleConditionReports).where(and(eq(vehicleConditionReports.transactionId,id),eq(vehicleConditionReports.stage,stage),inArray(vehicleConditionReports.status,["submitted","reviewed","disputed"]))).orderBy(desc(vehicleConditionReports.id)).limit(1))[0];
}
export async function hasCompletedConditionReport(db:Reader,id:number,stage:InspectionStage){
  const report=await findRegularReport(db,id,stage);
  return Boolean(report&&["submitted","reviewed"].includes(report.status)&&report.photoKeys);
}
async function findApplicationReport(db:Reader,id:number,stage:InspectionStage){
  return (await db.select().from(applicationConditionReports).where(and(eq(applicationConditionReports.applicationId,id),eq(applicationConditionReports.stage,stage))).limit(1))[0];
}
function safeReport(r:{id:number;status:string;odometerReading:number|null;fuelLevel:string|null;notes:string|null;createdAt:Date;submittedAt?:Date|null;updatedAt?:Date|null}|undefined){
  return r?{id:r.id,status:r.status,odometerReading:r.odometerReading,fuelLevel:r.fuelLevel,notes:r.notes,recordedAt:r.submittedAt||r.updatedAt||r.createdAt}:null;
}
async function getStage(db:Reader,t:Resolved,stage:InspectionStage){
  if(t.type==="transaction"){
    const [report,photos]=await Promise.all([findRegularReport(db,t.id,stage),db.select({id:transactionDocuments.id,view:transactionDocuments.conditionEvidenceView,filename:transactionDocuments.originalFilename,createdAt:transactionDocuments.createdAt}).from(transactionDocuments).where(and(eq(transactionDocuments.transactionId,t.id),eq(transactionDocuments.documentType,"condition_photo"),eq(transactionDocuments.conditionStage,stage))).orderBy(desc(transactionDocuments.id))]);
    return {stage,vehicleId:t.vehicleId,vehicleName:t.vehicleName,report:safeReport(report),photos,canCapture:!report&&isRegularInspectionOpen(t.status,stage),canOpen:false};
  }
  const report=await findApplicationReport(db,t.id,stage);
  const photos=report?await db.select({id:applicationConditionPhotos.id,view:applicationConditionPhotos.view,filename:applicationConditionPhotos.originalFilename,createdAt:applicationConditionPhotos.createdAt}).from(applicationConditionPhotos).where(eq(applicationConditionPhotos.reportId,report.id)).orderBy(desc(applicationConditionPhotos.id)):[];
  const pickup=stage==="return"?await findApplicationReport(db,t.id,"pickup"):null;
  return {stage,vehicleId:report?.vehicleId||pickup?.vehicleId||t.vehicleId,vehicleName:report?.vehicleName||pickup?.vehicleName||t.vehicleName,report:report?.status==="submitted"?safeReport(report):null,photos,canCapture:report?.status==="open"&&t.status==="approved"&&t.signed,canOpen:!report&&t.status==="approved"&&t.signed&&(stage==="pickup"||pickup?.status==="submitted")};
}

const matchesImage=(bytes:Buffer,mime:string)=>mime==="image/jpeg"?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:mime==="image/png"?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP";

export const conditionInspectionsRouter=router({
  list:protectedProcedure.query(async({ctx})=>{
    const db=await getDatabase();
    const [regular,applications]=await Promise.all([
      db.select({reference:vehicleTransactions.reference,vehicleName:vehicleTransactions.vehicleName,status:vehicleTransactions.status}).from(vehicleTransactions).where(and(eq(vehicleTransactions.userId,ctx.user.id),eq(vehicleTransactions.transactionType,"rental"),inArray(vehicleTransactions.status,["ready_for_pickup","active_rental","return_pending","settlement_pending","completed"]))).orderBy(desc(vehicleTransactions.updatedAt)).limit(50),
      db.select({id:rentalApplications.id,status:rentalApplications.status,rentalPlanSnapshot:rentalApplications.rentalPlanSnapshot,pickupDepositVehicle:rentalApplications.pickupDepositVehicle}).from(rentalApplications).where(and(eq(rentalApplications.userId,ctx.user.id),eq(rentalApplications.applicationType,"rent_to_own"),eq(rentalApplications.status,"approved"))).orderBy(desc(rentalApplications.updatedAt)).limit(50),
    ]);
    return [...regular.map(r=>({target:{type:"transaction" as const,reference:r.reference},reference:r.reference,vehicleName:r.vehicleName,status:r.status})),...applications.map(a=>({target:{type:"application" as const,applicationId:a.id},reference:"DC-RTO"+a.id,vehicleName:readApplicationRentalPlan(a.rentalPlanSnapshot)?.vehicleName||a.pickupDepositVehicle?.replaceAll("-"," ")||"Rent-to-own vehicle",status:a.status}))];
  }),
  get:protectedProcedure.input(targetInput).query(async({ctx,input})=>{
    const db=await getDatabase(),t=await resolveTarget(db,ctx.user,input);
    const stages=await Promise.all([getStage(db,t,"pickup"),getStage(db,t,"return")]);
    const schedule=t.type==="transaction"?(await db.select({handoffStatus:transactionSchedules.handoffStatus}).from(transactionSchedules).where(eq(transactionSchedules.transactionId,t.id)).limit(1))[0]:null;
    const pickup=stages.find(s=>s.stage==="pickup")?.report?.odometerReading;
    const returned=stages.find(s=>s.stage==="return")?.report?.odometerReading;
    const mileageUsage=t.mileage&&pickup!=null&&returned!=null?estimateMileageUsage(t.mileage.terms,t.mileage.days,pickup,returned):null;
    return {reference:t.reference,vehicleName:t.vehicleName,vehicleId:t.vehicleId,status:t.status,handoffStatus:schedule?.handoffStatus??null,stages,mileageUsage};
  }),
  openApplicationStage:adminProcedure.input(z.object({applicationId:z.number().int().positive(),stage:stageInput,vehicleId:z.string().min(1).max(96),present:z.literal(true)})).mutation(async({ctx,input})=>{
    const db=await getDatabase();
    return db.transaction(async tx=>{
      const t=await resolveTarget(tx,ctx.user,{type:"application",applicationId:input.applicationId},true);
      if(t.type!=="application"||t.status!=="approved"||!t.signed)throw fail("The approved, signed rent-to-own application is required.");
      const existing=await findApplicationReport(tx,t.id,input.stage);
      if(existing)return {success:true};
      const pickup=await findApplicationReport(tx,t.id,"pickup");
      if(input.stage==="return"&&pickup?.status!=="submitted")throw fail("Complete the pickup inspection before opening its return inspection.");
      const expected=pickup?.vehicleId||t.vehicleId;
      if(expected&&expected!==input.vehicleId)throw fail("Confirm the vehicle already associated with this rental.");
      const v=confirmedInventory.find(v=>v.id===input.vehicleId);
      if(!v)throw fail("Choose the actual fleet vehicle present for inspection.");
      await tx.insert(applicationConditionReports).values({applicationId:t.id,vehicleId:v.id,vehicleName:v.year+" "+v.make+" "+v.model+" · "+v.color,stage:input.stage,status:"open",openedByUserId:ctx.user.id});
      return {success:true};
    });
  }),
  upload:protectedProcedure.input(z.object({target:targetInput,stage:stageInput,view:z.enum(conditionViews),filename:z.string().trim().min(1).max(120),contentType:z.enum(["image/jpeg","image/png","image/webp"]),base64:z.string().min(100).max(8_400_000)})).mutation(async({ctx,input})=>{
    const limited=consumeRateLimit({key:rateLimitKey(ctx.req,"guided_condition_photo",String(ctx.user.id)),limit:60,windowMs:60*60_000});
    if(!limited.allowed)throw new TRPCError({code:"TOO_MANY_REQUESTS",message:"Please wait before uploading additional inspection photos."});
    const bytes=Buffer.from(input.base64,"base64");
    if(bytes.length>6*1024*1024||!matchesImage(bytes,input.contentType))throw new TRPCError({code:"BAD_REQUEST",message:"Choose a clear JPG, PNG or WEBP photo no larger than 6 MB."});
    const db=await getDatabase();
    return db.transaction(async tx=>{
      const t=await resolveTarget(tx,ctx.user,input.target,true);
      const stage=await getStage(tx,t,input.stage);
      if(!stage.canCapture)throw fail("This inspection is not open for photos, or it has already been submitted.");
      const ext=input.contentType==="image/png"?"png":input.contentType==="image/webp"?"webp":"jpg";
      let key:string;
      try{({key}=await storagePut("condition-inspections/"+t.userId+"/"+t.type+"/"+t.id+"/"+input.stage+"/"+input.view+"-"+nanoid(16)+"."+ext,bytes,input.contentType));}
      catch{throw new TRPCError({code:"SERVICE_UNAVAILABLE",message:"The photo could not be stored securely. Try again."});}
      if(t.type==="transaction"){
        const [inserted]=await tx.insert(transactionDocuments).values({transactionId:t.id,userId:t.userId,documentType:"condition_photo",conditionStage:input.stage,conditionEvidenceView:input.view,storageKey:key,originalFilename:input.filename,contentType:input.contentType,status:"pending"});
        await tx.insert(transactionEvents).values({transactionId:t.id,actorUserId:ctx.user.id,actorType:ctx.user.role==="admin"?"admin":"customer",eventType:"condition.evidence_uploaded",fromStatus:t.status,toStatus:t.status,metadata:JSON.stringify({stage:input.stage,view:input.view,documentId:Number(inserted.insertId)})});
      }else{
        const r=await findApplicationReport(tx,t.id,input.stage);
        if(!r||r.status!=="open")throw fail("This inspection is no longer open.");
        await tx.insert(applicationConditionPhotos).values({reportId:r.id,userId:t.userId,capturedByUserId:ctx.user.id,view:input.view,storageKey:key,originalFilename:input.filename,contentType:input.contentType});
      }
      return {success:true};
    });
  }),
  submit:protectedProcedure.input(z.object({target:targetInput,stage:stageInput,odometerReading:z.number().int().min(0).max(2000000),fuelLevel:z.enum(fuelLevels),notes:z.string().trim().max(2000).optional(),acknowledgesCondition:z.literal(true)})).mutation(async({ctx,input})=>{
    if(input.notes && (/\b(?:password|passcode|pin|social security|ssn|card number|driver.?s? license number)\b\s*(?:is|:|=|#)\s*\S+/i.test(input.notes)||/(?:^|[^0-9])\d{3}[- ]?\d{2}[- ]?\d{4}(?![0-9])/.test(input.notes)||/\d{13,19}/.test(input.notes.replace(/[^0-9]/g,"")))) throw new TRPCError({code:"BAD_REQUEST",message:"Remove personal identification and payment information from the condition notes."});
    const db=await getDatabase();
    return db.transaction(async tx=>{
      const t=await resolveTarget(tx,ctx.user,input.target,true);
      const stage=await getStage(tx,t,input.stage);
      if(stage.report)return {success:true};
      if(!stage.canCapture)throw fail("This inspection is not open.");
      const missing=missingConditionViews(stage.photos);
      if(missing.length)throw fail("Add all required photo views before submitting: "+missing.map(v=>v.replaceAll("_"," ")).join(", ")+".");
      if(input.stage==="return"){
        const prior=t.type==="transaction"?await findRegularReport(tx,t.id,"pickup"):await findApplicationReport(tx,t.id,"pickup");
        if(prior?.odometerReading!=null&&input.odometerReading<prior.odometerReading)throw fail("The return odometer cannot be below the pickup odometer. Confirm the reading with staff.");
      }
      if(t.type==="transaction"){
        const photos=await tx.select({key:transactionDocuments.storageKey}).from(transactionDocuments).where(and(eq(transactionDocuments.transactionId,t.id),eq(transactionDocuments.documentType,"condition_photo"),eq(transactionDocuments.conditionStage,input.stage)));
        await tx.insert(vehicleConditionReports).values({transactionId:t.id,stage:input.stage,completedByUserId:ctx.user.id,odometerReading:input.odometerReading,fuelLevel:input.fuelLevel,notes:input.notes||null,photoKeys:JSON.stringify(photos.map(p=>p.key)),status:"submitted"});
        const isReturn=input.stage==="return";
        const status=isReturn&&t.status==="active_rental"?"return_pending":t.status;
        await tx.update(vehicleTransactions).set({status,conditionStatus:isReturn?"return_complete":"pickup_complete",...(isReturn?{currentStep:"return"}:{})}).where(eq(vehicleTransactions.id,t.id));
        await tx.insert(transactionEvents).values({transactionId:t.id,actorUserId:ctx.user.id,actorType:ctx.user.role==="admin"?"admin":"customer",eventType:"condition."+input.stage+"_report_submitted",fromStatus:t.status,toStatus:status,metadata:JSON.stringify({stage:input.stage,photoCount:photos.length,hasOdometerReading:true,hasFuelLevel:true})});
      }else{
        const r=await findApplicationReport(tx,t.id,input.stage);if(!r||r.status!=="open")throw fail("Inspection is unavailable.");
        await tx.update(applicationConditionReports).set({status:"submitted",completedByUserId:ctx.user.id,odometerReading:input.odometerReading,fuelLevel:input.fuelLevel,notes:input.notes||null,submittedAt:new Date()}).where(eq(applicationConditionReports.id,r.id));
      }
      return {success:true};
    });
  }),
  openPhoto:protectedProcedure.input(z.object({target:targetInput,id:z.number().int().positive()})).mutation(async({ctx,input})=>{
    const limit=consumeRateLimit({key:rateLimitKey(ctx.req,"condition_photo_read",String(ctx.user.id)),limit:80,windowMs:60*60_000});
    if(!limit.allowed)throw new TRPCError({code:"TOO_MANY_REQUESTS"});
    const db=await getDatabase(),t=await resolveTarget(db,ctx.user,input.target);
    let key:string|undefined;
    if(t.type==="transaction"){
      const [p]=await db.select({key:transactionDocuments.storageKey}).from(transactionDocuments).where(and(eq(transactionDocuments.id,input.id),eq(transactionDocuments.transactionId,t.id),eq(transactionDocuments.documentType,"condition_photo"))).limit(1);
      key=p?.key;
    }else{
      const [p]=await db.select({key:applicationConditionPhotos.storageKey}).from(applicationConditionPhotos).innerJoin(applicationConditionReports,eq(applicationConditionPhotos.reportId,applicationConditionReports.id)).where(and(eq(applicationConditionPhotos.id,input.id),eq(applicationConditionReports.applicationId,t.id))).limit(1);
      key=p?.key;
    }
    if(!key)throw new TRPCError({code:"NOT_FOUND",message:"Inspection photo not found."});
    return {url:await storageGetSignedUrl(key)};
  })
});
