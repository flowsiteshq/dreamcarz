import { estimateMileageUsage, mileageTermsText } from "@shared/rentalCheckout";
import { useState } from "react";
import { Camera, CheckCircle2, ClipboardCheck, LockKeyhole } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { confirmedInventory } from "@/lib/confirmedFleet";
import { conditionGuide, conditionViews, fuelLevels, missingConditionViews, type ConditionView, type InspectionStage } from "@shared/conditionInspection";

export type InspectionTarget = {type:"transaction";reference:string}|{type:"application";applicationId:number};
type Photo = {id:number;view:string|null;filename:string|null;createdAt:Date|string};
type Report = {id:number;status:string;odometerReading:number|null;fuelLevel:string|null;notes:string|null;recordedAt:Date|string};
type Stage = {stage:InspectionStage;vehicleId:string|null;vehicleName:string;report:Report|null;photos:Photo[];canCapture:boolean;canOpen:boolean};
type ImageType = "image/jpeg"|"image/png"|"image/webp";
const dateLabel=(value:Date|string)=>new Date(value).toLocaleString();
const keyOf=(t:InspectionTarget)=>t.type==="transaction"?t.reference:"application-"+t.applicationId;
const primary="rounded-xl bg-[#a51c34] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";
const secondary="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 disabled:opacity-50";
function readBase64(blob:Blob){return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");reader.onerror=()=>reject(new Error("Could not read this photo."));reader.readAsDataURL(blob);});}
async function preparePhoto(file:File):Promise<{filename:string;contentType:ImageType;base64:string}>{
  if(["image/jpeg","image/png","image/webp"].includes(file.type)&&file.size<=6*1024*1024){
    return {filename:file.name.slice(-120)||"inspection.jpg",contentType:file.type as ImageType,base64:await readBase64(file)};
  }
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();
    await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("This image could not be opened. Please take a new JPG photo."));image.src=url;});
    const scale=Math.min(1,2200/Math.max(image.width,image.height));
    const canvas=document.createElement("canvas");canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Photo processing is unavailable.");
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Unable to prepare photo.")),"image/jpeg",0.86));
    if(blob.size>6*1024*1024)throw new Error("Photo is too large; please take a smaller photo.");
    return {filename:(file.name.replace(/\.[^.]+$/,"").slice(-110)||"inspection")+".jpg",contentType:"image/jpeg",base64:await readBase64(blob)};
  }finally{URL.revokeObjectURL(url);}
}
function usePhotoViewer(target:InspectionTarget){
  const open=trpc.conditionInspections.openPhoto.useMutation();
  const [error,setError]=useState("");
  async function view(id:number){
    setError("");
    const popup=window.open("about:blank","_blank");
    if(popup)popup.opener=null;
    try{const {url}=await open.mutateAsync({target,id});if(popup)popup.location.replace(url);else window.location.assign(url);}
    catch(e){popup?.close();setError(e instanceof Error?e.message:"Unable to open photo.");}
  }
  return {view,error,busy:open.isPending};
}
function StagePanel({target,info,staff,refresh}:{target:InspectionTarget;info:Stage;staff:boolean;refresh:()=>void}){
  const [odometer,setOdometer]=useState("");
  const [fuel,setFuel]=useState<(typeof fuelLevels)[number]|"">("");
  const [notes,setNotes]=useState("");
  const [ack,setAck]=useState(false);
  const [present,setPresent]=useState(false);
  const [vehicle,setVehicle]=useState("");
  const [processing,setProcessing]=useState(false);
  const [error,setError]=useState("");
  const upload=trpc.conditionInspections.upload.useMutation();
  const submit=trpc.conditionInspections.submit.useMutation();
  const open=trpc.conditionInspections.openApplicationStage.useMutation();
  const viewer=usePhotoViewer(target);
  const missing=missingConditionViews(info.photos);
  const busy=processing||upload.isPending||submit.isPending||open.isPending;
  const pickup=info.stage==="pickup";
  const title=pickup?"Pickup inspection":"Return inspection";
  async function take(view:ConditionView,file?:File){
    if(!file)return;
    setError("");setProcessing(true);
    try{await upload.mutateAsync({target,stage:info.stage,view,...await preparePhoto(file)});refresh();}
    catch(e){setError(e instanceof Error?e.message:"Could not save photo.");}
    finally{setProcessing(false);}
  }
  async function complete(){
    if(!fuel||!ack||!odometer.trim()||missing.length)return;
    setError("");
    try{await submit.mutateAsync({target,stage:info.stage,odometerReading:Number(odometer),fuelLevel:fuel,notes,acknowledgesCondition:true});refresh();}
    catch(e){setError(e instanceof Error?e.message:"Unable to submit inspection.");}
  }
  async function start(){
    if(target.type!=="application"||!present||!(info.vehicleId||vehicle))return;
    setError("");
    try{await open.mutateAsync({applicationId:target.applicationId,stage:info.stage,vehicleId:info.vehicleId||vehicle,present:true});refresh();}
    catch(e){setError(e instanceof Error?e.message:"Unable to open inspection.");}
  }
  return <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-bold">{title}</h3><span className={"rounded-full px-3 py-1 text-xs font-semibold "+(info.report?"bg-green-100 text-green-800":info.canCapture?"bg-red-50 text-[#a51c34]":"bg-gray-100 text-gray-600")}>{info.report?"Recorded":info.canCapture?"Ready for photos":"Not open yet"}</span></div>
    <p className="mt-2 text-sm leading-6 text-gray-600">{pickup?"Walk around the vehicle with DreamCarz staff before receiving the keys. Photograph existing condition and damage.":"Walk around the vehicle at return, before settlement. Retake the same angles, record mileage and fuel, and document any changes."}</p>
    {staff&&target.type==="application"&&info.canOpen&&!info.canCapture&&!info.report&&<div className="mt-4 space-y-3 rounded-xl bg-gray-50 p-4">{info.vehicleId?<p className="text-sm font-semibold">{info.vehicleName}</p>:<label className="block text-sm font-semibold">Actual vehicle present<select className="mt-2 w-full rounded-lg border bg-white p-3" value={vehicle} onChange={e=>setVehicle(e.target.value)}><option value="">Select vehicle</option>{confirmedInventory.map(v=><option key={v.id} value={v.id}>{v.year} {v.make} {v.model} · {v.color}</option>)}</select></label>}<label className="flex gap-2 text-sm"><input type="checkbox" checked={present} onChange={e=>setPresent(e.target.checked)}/> I confirm this vehicle is physically present for inspection.</label><button type="button" className={primary} disabled={!present||!(info.vehicleId||vehicle)||busy} onClick={()=>void start()}>Open {info.stage} inspection</button></div>}
    {info.report&&<div className="mt-4 rounded-xl bg-green-50 p-4 text-sm"><p className="flex items-center gap-2 font-semibold text-green-800"><CheckCircle2 size={18}/> Inspection {info.report.status} · {dateLabel(info.report.recordedAt)}</p><p className="mt-2">Odometer: {info.report.odometerReading?.toLocaleString()??"Not recorded"} miles · Fuel: {info.report.fuelLevel??"Not recorded"}</p>{info.report.notes&&<p className="mt-2 whitespace-pre-wrap">Notes: {info.report.notes}</p>}</div>}
    {(info.canCapture||info.report||info.photos.length>0)&&<div className="mt-5">
      {info.canCapture&&<div className="mb-4"><p className="font-semibold">{conditionViews.length-missing.length} of {conditionViews.length} required views saved</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#a51c34]" style={{width:((conditionViews.length-missing.length)/conditionViews.length*100)+"%"}}/></div><p className="mt-2 text-xs text-gray-600">Use daylight or good lighting; keep the vehicle parked and the whole area in frame. Add extra close-ups of every existing dent, scrape, crack or stain. Avoid people and personal documents in photos.</p></div>}
      <div className="grid gap-3 md:grid-cols-2">{conditionViews.map((view,index)=>{
        const photos=info.photos.filter(p=>p.view===view);
        return <article key={view} className="rounded-xl border border-gray-200 p-4">
          <div className="flex items-start justify-between gap-2"><h4 className="font-semibold">{index+1}. {conditionGuide[view].title}</h4>{photos.length>0&&<CheckCircle2 className="shrink-0 text-green-700" size={18}/>}</div>
          {info.canCapture&&<p className="mt-2 text-sm leading-5 text-gray-600">{conditionGuide[view].instruction}</p>}
          {photos.length>0&&<div className="mt-3 space-y-2">{photos.map((p,i)=><button type="button" key={p.id} disabled={viewer.busy} className="block text-left text-sm font-semibold text-[#a51c34] underline underline-offset-2" onClick={()=>void viewer.view(p.id)}>View photo {i+1} · {dateLabel(p.createdAt)}</button>)}</div>}
          {info.canCapture&&<label className={"mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#a51c34] p-3 text-sm font-semibold text-[#a51c34] "+(busy?"pointer-events-none opacity-50":"")}><Camera size={18}/>{photos.length?"Add detail photo":"Take photo or upload"}<input className="sr-only" type="file" accept="image/*" capture="environment" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value="";void take(view,file);}}/></label>}
          {!info.canCapture&&!photos.length&&<p className="mt-2 text-xs text-gray-500">No photo on file.</p>}
        </article>;
      })}</div>
    </div>}
    {info.canCapture&&<div className="mt-5 grid gap-4 border-t pt-5">
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Odometer (miles)<input className="mt-2 w-full rounded-xl border p-3" inputMode="numeric" type="number" min="0" max="2000000" step="1" value={odometer} onChange={e=>setOdometer(e.target.value)} placeholder="Enter total mileage"/></label><label className="text-sm font-semibold">Fuel level<select className="mt-2 w-full rounded-xl border p-3" value={fuel} onChange={e=>setFuel(e.target.value as typeof fuel)}><option value="">Select fuel level</option>{fuelLevels.map(f=><option key={f}>{f}</option>)}</select></label></div>
      <label className="text-sm font-semibold">Condition notes<textarea className="mt-2 w-full rounded-xl border p-3" rows={3} maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Describe existing damage, changes, stains, missing equipment or other details."/></label>
      <label className="flex items-start gap-3 text-sm leading-6"><input className="mt-1 accent-[#a51c34]" type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I confirm these photos and readings accurately document the vehicle's condition at {info.stage}. I understand this record will be retained with this rental.</label>
      <button type="button" className={primary} disabled={busy||missing.length>0||!ack||!fuel||!odometer.trim()||!Number.isInteger(Number(odometer))||Number(odometer)<0||Number(odometer)>2000000} onClick={()=>void complete()}>{busy?"Saving…":"Submit "+title.toLowerCase()}</button>
      <p className="text-xs text-gray-600">Photos are saved as you take them. Once submitted, the inspection is preserved as a record.</p>
    </div>}
    {!info.canCapture&&!info.report&&!info.photos.length&&!info.canOpen&&<p className="mt-4 text-sm text-gray-500">This inspection will become available at the appropriate vehicle handoff stage.</p>}
    {(error||viewer.error)&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error||viewer.error}</p>}
  </section>;
}
function Compare({target,pickup,returned,mileageUsage}:{target:InspectionTarget;pickup:Stage;returned:Stage;mileageUsage:ReturnType<typeof estimateMileageUsage>}){
  const viewer=usePhotoViewer(target);
  if(!pickup.report||!returned.report)return null;
  const miles=pickup.report.odometerReading!=null&&returned.report.odometerReading!=null?returned.report.odometerReading-pickup.report.odometerReading:null;
  return <section className="rounded-2xl border bg-white p-4 sm:p-6"><h3 className="text-xl font-bold">Compare pickup and return</h3><p className="mt-2 text-sm text-gray-600">Review matching views and report any differences to DreamCarz. No damage charge is calculated automatically.</p>{miles!=null&&<p className="mt-3 font-semibold">{miles.toLocaleString()} miles driven · Fuel: {pickup.report.fuelLevel??"Not recorded"} → {returned.report.fuelLevel??"Not recorded"}</p>}{mileageUsage&&<div className="mt-4 rounded-xl border bg-gray-50 p-4 text-sm"><h4 className="font-bold">Mileage reconciliation</h4><p className="mt-1">{mileageTermsText(mileageUsage.terms)}</p><div className="mt-2 grid gap-1"><p>Agreed rental days: {mileageUsage.days}</p><p>Included miles: {mileageUsage.includedMiles===null?"Unlimited":mileageUsage.includedMiles.toLocaleString()}</p><p>Chargeable miles: {mileageUsage.chargeableMiles.toLocaleString()}</p><p className="font-bold">Estimated mileage charge: {new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(mileageUsage.mileageChargeCents/100)}</p></div><p className="mt-2 text-xs text-gray-600">Staff will reconcile extensions, prepaid mileage and actual terms before finalizing any amount. No charge is applied automatically.</p></div>}<div className="mt-4 divide-y"><div className="grid grid-cols-3 gap-2 pb-2 text-xs font-semibold text-gray-600"><span>View</span><span>Pickup</span><span>Return</span></div>{conditionViews.map(view=><div key={view} className="grid grid-cols-3 gap-2 py-3 text-sm"><span className="font-semibold">{conditionGuide[view].title}</span>{[pickup,returned].map(s=><div key={s.stage} className="space-y-2">{s.photos.filter(p=>p.view===view).map((p,i)=><button type="button" key={p.id} disabled={viewer.busy} onClick={()=>void viewer.view(p.id)} className="block text-[#a51c34] underline">Photo {i+1}</button>)}</div>)}</div>)}</div>{viewer.error&&<p role="alert" className="text-sm text-red-700">{viewer.error}</p>}</section>;
}
export function ConditionInspection({target,staff=false}:{target:InspectionTarget;staff?:boolean}){
  const query=trpc.conditionInspections.get.useQuery(target);
  const confirmHandoff=trpc.transactions.confirmHandoff.useMutation({onSuccess:()=>void query.refetch()});
  if(query.isLoading)return <p className="p-4 text-sm text-gray-600">Loading inspection records…</p>;
  if(query.error)return <p role="alert" className="p-4 text-sm text-red-700">{query.error.message}</p>;
  if(!query.data)return null;
  const stages=query.data.stages;
  const pickup=stages.find(s=>s.stage==="pickup"),returned=stages.find(s=>s.stage==="return");
  return <div className="mt-4 space-y-4"><div className="flex items-start gap-3"><ClipboardCheck className="mt-1 shrink-0 text-[#a51c34]"/><div><p className="text-lg font-bold">Vehicle condition inspections</p><p className="text-sm text-gray-600">{pickup?.vehicleName||query.data.vehicleName} · {query.data.reference}</p><p className="mt-2 flex items-center gap-1 text-xs text-gray-600"><LockKeyhole size={14}/> Photos are private to this rental and authorized DreamCarz staff.</p></div></div>{stages.map(s=><StagePanel key={s.stage} target={target} info={s} staff={staff} refresh={()=>void query.refetch()}/>)}{!staff&&target.type==="transaction"&&query.data.status==="ready_for_pickup"&&<section className="rounded-2xl border bg-white p-4"><h3 className="font-bold">Confirm vehicle handoff</h3>{query.data.handoffStatus==="customer_verified"?<p className="mt-2 text-sm text-green-800">Handoff confirmed. DreamCarz will activate your rental.</p>:<><p className="mt-2 text-sm text-gray-600">Confirm after staff marks the vehicle as arrived, your pickup inspection is submitted, and you have received the vehicle.</p><button type="button" className={primary+" mt-3"} disabled={!pickup?.report||query.data.handoffStatus!=="arrived"||confirmHandoff.isPending} onClick={()=>confirmHandoff.mutate({reference:target.reference,acknowledgesHandoff:true})}>{confirmHandoff.isPending?"Confirming…":"Confirm vehicle handoff"}</button>{confirmHandoff.error&&<p role="alert" className="mt-2 text-sm text-red-700">{confirmHandoff.error.message}</p>}</>}</section>}{pickup&&returned&&<Compare target={target} pickup={pickup} returned={returned} mileageUsage={query.data.mileageUsage}/>}</div>;
}
export function ConditionInspectionButton({target,staff=false}:{target:InspectionTarget;staff?:boolean}){
  const [show,setShow]=useState(false);
  return <div className="mt-3"><button type="button" className={secondary} onClick={()=>setShow(s=>!s)} aria-expanded={show}>{show?"Hide vehicle inspection":"Open vehicle pickup & return inspections"}</button>{show&&<ConditionInspection target={target} staff={staff}/>}</div>;
}
export function ConditionInspectionRecords(){
  const records=trpc.conditionInspections.list.useQuery();
  return <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 sm:p-8"><h2 className="text-2xl font-bold">Vehicle inspection records</h2><p className="mt-2 text-sm leading-6 text-gray-600">View the photos, odometer, fuel and condition notes from pickup and return. These records remain with your rental.</p>{records.isLoading?<p className="mt-4 text-sm">Loading inspections…</p>:records.error?<p role="alert" className="mt-4 text-sm text-red-700">{records.error.message}</p>:records.data?.length?<div className="mt-4 space-y-4">{records.data.map(r=><article key={keyOf(r.target)} className="rounded-xl border p-4"><p className="font-semibold">{r.vehicleName}</p><p className="mt-1 text-xs text-gray-600">{r.reference} · {r.status.replaceAll("_"," ")}</p><ConditionInspectionButton target={r.target}/></article>)}</div>:<p className="mt-4 text-sm text-gray-500">Your inspection records will appear when a rental is ready for pickup.</p>}</section>;
}
