import { useState, useRef } from "react";
import { CalendarClock, Car, ChevronLeft, ChevronRight, ClipboardCheck, CreditCard,
  FileText, Handshake, RefreshCw, ShieldCheck, Users, UserPlus, Wrench, ArrowUpRight } from "lucide-react";
import { trpc } from "@/lib/trpc";
import "./admin-overview.css";

export type DashboardFocus = {
  reference?: string; customerId?: number; applicationId?: number; reservationId?: number;
  ledgerUserId?: number; signupId?: number;
};
type Open = (section:string, focus?:DashboardFocus) => void;
type Tone = "red" | "green" | "amber" | "gray" | "blue";
type Filter = "All" | "Payments" | "Returns" | "Reviews" | "Past due" | "Late returns";
type Group = "Customers" | "Applications" | "Signups";
type Row = {
  key:string; name:string; detail:string; badge:string; tone:Tone;
  open:()=>void; category?:Filter; rank?:number; date?:number; late?:boolean; secondary?:string;
};
const dollars = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const usd = (cents:number)=>dollars.format(cents/100);
const human = (s:string)=>s.charAt(0).toUpperCase()+s.slice(1).replaceAll("_"," ");
const typeName = (s?:string) => s === "rent_to_own" ? "Rent-to-own" : s ? human(s) : "";
const stamp = (date:Date|string, clock=false, timezone?:string|null) =>
  new Date(date).toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",
    ...(clock ? {hour:"numeric",minute:"2-digit",timeZoneName:"short"} as const : {}),
    ...(timezone ? {timeZone:timezone} : {})});
function elapsed(ms:number) {
  const minutes=Math.max(1,Math.floor(ms/60000));
  return minutes<60 ? minutes+"m" : minutes<1440 ? Math.floor(minutes/60)+"h" : Math.floor(minutes/1440)+"d";
}
const initials=(name:string)=>name.includes("@") ? name[0].toUpperCase() :
  name.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase();
const refresh = {refetchOnWindowFocus:true,refetchInterval:60_000,refetchIntervalInBackground:false,retry:1};
const quick = [
  ["admin-leads","Leads",UserPlus],["admin-customers","Customers",Users],["admin-appointments","Appointments",CalendarClock],
  ["admin-rentals","Rentals & sales",Car],["admin-reviews","Review queue",ClipboardCheck],
  ["admin-maintenance","Maintenance",Wrench],["admin-dcp","DCP & pricing",FileText],
  ["admin-roles","Users & roles",ShieldCheck],["admin-partners","Partners",Handshake],
] as const;

function RecordList({rows,empty,avatars=false}:{rows:Row[];empty:string;avatars?:boolean}) {
  const [index,setIndex]=useState(0);
  const pages=Math.ceil(rows.length/5);
  const page=Math.max(0,Math.min(pages-1,index));
  if(!rows.length) return <p className="op-empty">{empty}</p>;
  return <>
    <ul className="op-list">{rows.slice(page*5,page*5+5).map(row=><li key={row.key}>
      <button type="button" onClick={row.open} className="op-record">
        {avatars ? <span className="op-avatar" aria-hidden>{initials(row.name)}</span> : <span className="op-dot" data-tone={row.tone} aria-hidden/>}
        <span className="op-who"><strong>{row.name}</strong><small>{row.detail}</small></span>
        <span className="op-fact"><span className="op-badge" data-tone={row.tone}>{row.badge}</span>{row.secondary && <small>{row.secondary}</small>}</span>
        <ChevronRight size={15} aria-hidden/>
      </button>
    </li>)}</ul>
    {pages>1 && <div className="op-pages"><span>{page*5+1}–{Math.min(page*5+5,rows.length)} of {rows.length}</span>
      <button type="button" aria-label="Previous five" disabled={page===0} onClick={()=>setIndex(page-1)}><ChevronLeft size={16}/></button>
      <button type="button" aria-label="Next five" disabled={page===pages-1} onClick={()=>setIndex(page+1)}><ChevronRight size={16}/></button>
    </div>}
  </>;
}

export default function AdminOverview({onOpen}:{onOpen:Open}) {
  const overview=trpc.operations.dashboardOverview.useQuery(undefined,refresh);
  const ledger=trpc.trustScore.paymentAttention.useQuery(undefined,refresh);
  const [selected,setSelected]=useState<Group|null>(null);
  const [filter,setFilter]=useState<Filter>("All");
  const customers=useRef<HTMLElement>(null);
  const queue=useRef<HTMLElement>(null);
  const refreshing=overview.isFetching || ledger.isFetching;
  const reload=()=>{void overview.refetch(); void ledger.refetch();};
  const data=overview.data;
  if (!data) return <div className="op-board">
    {overview.isError ? <div role="alert" className="op-warning">Dashboard data unavailable. <button onClick={reload}>Retry</button></div> :
      <div role="status" className="op-empty"><RefreshCw className="animate-spin" size={18}/> Loading customer and rental activity…</div>}
  </div>;
  const group=selected ?? (data.recent.length ? "Customers" : data.signups.length ? "Signups" : data.requests.length ? "Applications" : "Customers");
  const now=+new Date(data.asOf);
  const reports=ledger.isError ? undefined : ledger.data?.rows;
  const reportsByUser=new Map(reports?.map(r=>[r.userId,r] as const));
  const latePayments=reports?.filter(row=>row.status==="overdue") ?? [];
  const verified=reports?.filter(row=>row.status!=="review").length ?? 0;
  const lateTotal=latePayments.reduce((total,row)=>total+row.overdueCents,0);
  const lateReturns=data.rentals.filter(item=>item.state==="overdue");
  const dueSoon=data.rentals.filter(item=>item.state==="soon");
  const lateIds=new Set(lateReturns.map(row=>row.userId));
  const applications=data.requests.filter(a=>a.review);
  const reviewCount=applications.length+data.bookings.length+data.reviews.length;
  const application=(id:number)=>onOpen("admin-reviews",{applicationId:id});
  const transaction=(reference:string)=>onOpen("admin-rentals",{reference});
  const payment=(id:number)=>onOpen("admin-customers",{ledgerUserId:id});
  const focusList=(target:HTMLElement|null)=>{
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:"nearest"});
  };
  const show=(value:Filter)=>{setFilter(value);focusList(queue.current);};
  const activity:Row[]=[];
  for(const row of reports ?? []) {
    if(row.status==="current") continue;
    const late=row.status==="overdue";
    const through=row.reconciledThrough ? stamp(row.reconciledThrough,true,row.timezone) : null;
    activity.push({key:"pay"+row.userId,name:row.name,category:"Payments",late,open:()=>payment(row.userId),
      tone:late?"red":"amber",badge:late?usd(row.overdueCents)+" overdue":row.stale?"Out of date":"Check ledger",
      detail:late && row.dueAt ? "Due "+stamp(row.dueAt,true,row.timezone) : "Verify payment history",
      secondary:through?"As of "+through:undefined,rank:late?0:4,date:Date.parse(row.dueAt??row.reconciledThrough??"")||0});
  }
  for(const row of data.rentals) {
    const late=row.state==="overdue", soon=row.state==="soon", end=row.end?+new Date(row.end):0;
    activity.push({key:"due"+row.reference,name:row.name,category:"Returns",late,open:()=>transaction(row.reference),
      detail:row.vehicle+(row.end?" · "+stamp(row.end,true):""),tone:late?"red":soon?"amber":row.end?"green":"gray",
      badge:late?elapsed(now-end)+" overdue":soon?"Due in "+elapsed(end-now):row.end?"On rent":"No return date",
      secondary:"Vehicle return",rank:late?1:soon?3:row.end?9:6,date:end});
  }
  for(const row of data.payments) activity.push({key:"sale"+row.reference,name:row.name,category:"Payments",open:()=>transaction(row.reference),
    detail:row.vehicle+" · "+stamp(row.at),badge:row.status,secondary:row.cents!=null?usd(row.cents):undefined,
    tone:row.status==="Payment failed"?"red":"amber",rank:row.status==="Payment failed"?2:5,date:+new Date(row.at)});
  for(const row of data.issues) activity.push({key:"ins"+row.applicationId+row.date,name:row.name,category:"Payments",
    open:()=>application(row.applicationId),detail:"Insurance · "+row.date,badge:row.status==="declined"?"Declined":"Verify charge",
    secondary:usd(row.cents),tone:"amber",rank:2,date:Date.parse(row.date)});
  for(const row of data.pickup) activity.push({key:"hold"+row.id,name:row.name,category:"Payments",open:()=>application(row.id),
    detail:row.vehicle || "Rent-to-own",badge:"Deposit at pickup",secondary:usd(row.cents),tone:"blue",rank:7,date:+new Date(row.at)});
  for(const row of applications) activity.push({key:"app"+row.id,name:row.name,category:"Reviews",open:()=>application(row.id),
    detail:typeName(row.type)+" · "+stamp(row.at),badge:human(row.status),tone:row.status==="needs_attention"?"amber":"blue",rank:5,date:+new Date(row.at)});
  for(const row of data.bookings) activity.push({key:"book"+row.id,name:row.name,category:"Reviews",open:()=>onOpen("admin-reviews",{reservationId:row.id}),
    detail:"Reservation · "+row.vehicle,badge:human(row.status),tone:"blue",rank:5,date:+new Date(row.submittedAt)});
  for(const row of data.reviews) activity.push({key:"check"+row.reference,name:row.name,category:"Reviews",open:()=>transaction(row.reference),
    detail:row.vehicle,badge:human(row.status),tone:"amber",rank:5,date:+new Date(row.at)});
  const missing=reports ? Array.from(new Map(data.requests
    .filter(a=>a.type==="rent_to_own" && a.status==="approved" && !reportsByUser.has(a.userId))
    .map(a=>[a.userId,a] as const)).values()) : [];
  for (const row of missing) activity.push({key:"missing"+row.id,name:row.name,category:"Payments",open:()=>payment(row.userId),
    detail:"Rent-to-own · Verify payment history",badge:"No report",tone:"gray",rank:8,date:+new Date(row.at)});
  const filtered=activity.filter(r=>filter==="All" ? r.rank!==9 : filter==="Past due" ? r.category==="Payments"&&r.late :
    filter==="Late returns" ? r.category==="Returns"&&r.late : filter===r.category)
    .sort((a,b)=>(a.rank??0)-(b.rank??0) || (a.date??0)-(b.date??0));
  // Submissions are already sorted newest first. Show progress on a new
  // account even when it has no transaction or approved application yet.
  const latestRequest=new Map<number,(typeof data.requests)[number]>();
  for (const request of data.requests) {
    if (!latestRequest.has(request.userId)) latestRequest.set(request.userId,request);
  }
  const people:Row[]=group==="Applications" ? data.requests.map(item=>({
    key:"request"+item.id, name:item.name, detail:typeName(item.type)+(item.vehicle?" · "+item.vehicle:""), secondary:stamp(item.at),
    badge:human(item.status),tone:item.status==="approved"?"green":item.review?"amber":"gray",open:()=>application(item.id)
  })) : (group==="Signups"?data.signups:data.recent).map(item=>{
    const report=reportsByUser.get(item.userId);
    const request=item.status==="registered" ? latestRequest.get(item.userId) : undefined;
    const overdue=report?.status==="overdue", late=lateIds.has(item.userId);
    const open=()=>overdue ? payment(item.userId) : late ? transaction(lateReturns.find(row=>row.userId===item.userId)!.reference) :
      item.directory ? onOpen("admin-customers",{customerId:item.userId}) : item.applicationId ? application(item.applicationId) :
      item.reference ? transaction(item.reference) : request ? application(request.id) : onOpen("admin-leads",{signupId:item.userId});
    if (request && !overdue && !late) return {
      key:"user"+item.userId,name:item.name,open,detail:[typeName(request.type)+" application",request.vehicle].filter(Boolean).join(" · "),
      badge:human(request.status),secondary:stamp(item.joined),tone:request.review?"amber":request.status==="declined"?"gray":"blue",
    };
    return {key:"user"+item.userId,name:item.name,open,detail:[typeName(item.type),item.vehicle].filter(Boolean).join(" · ") || (item.customer?"Customer account":"Website account"),
      secondary:stamp(item.joined), badge:overdue?usd(report.overdueCents)+" overdue":late?"Return overdue":human(item.status),
      tone:overdue||late?"red":item.status==="active_rental"||item.status==="approved"?"green":item.status==="completed"?"gray":"blue"};
  });
  const countReview=(reports?.length??0)-verified+missing.length;
  const nextReview=reports?.find(row=>row.status==="review")?.userId ?? missing[0]?.userId;
  const totals=[
    {title:"New accounts",value:data.newCount,note:"Joined in the last 7 days",icon:UserPlus,alert:false,
      click:()=>{setSelected("Signups");focusList(customers.current);}},
    {title:"Past-due payments",value:verified?usd(lateTotal):"—",note:ledger.isError?"Reports unavailable":!reports?"Checking reports…":
      verified?latePayments.length+" of "+verified+" reconciled "+(verified===1?"account":"accounts"):countReview?"Reconciliation needed":"No payment reports",icon:CreditCard,alert:latePayments.length>0,
      click:()=>show(latePayments.length?"Past due":"Payments")},
    {title:"Overdue returns",value:lateReturns.length,note:dueSoon.length+" due in the next 24h",icon:CalendarClock,alert:lateReturns.length>0,
      click:()=>show(lateReturns.length?"Late returns":"Returns")},
    {title:"Awaiting review",value:reviewCount,note:applications.length+(applications.length===1?" application":" applications")+" · "+(reviewCount-applications.length)+" other",icon:ClipboardCheck,alert:false,click:()=>show("Reviews")},
  ];
  return <div className="op-board">
    <div className="op-toolbar">
      <span><span className="op-signal" data-error={overview.isError||ledger.isError}/>Updated {new Date(data.asOf).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZoneName:"short"})}</span>
      <button type="button" disabled={refreshing} onClick={reload}><RefreshCw size={14} className={refreshing?"animate-spin":""}/>{refreshing?"Updating":"Refresh"}</button>
    </div>
    {overview.isError && <p role="alert" className="op-warning">Refresh failed. Customer and fleet data may be outdated.</p>}
    {ledger.isError && <p role="alert" className="op-warning">Payment reports could not be loaded. Past-due balances are unavailable.</p>}
    <div className="op-totals">{totals.map(({title,value,note,icon:Icon,alert,click})=>
      <button type="button" key={title} className="op-total" onClick={click} data-alert={alert}>
        <span><Icon size={17}/>{title}<ArrowUpRight size={15}/></span><strong>{value}</strong><small>{note}</small>
      </button>)}</div>
    <div className="op-panels">
      <section className="op-panel" ref={customers} tabIndex={-1} aria-label="Recent customers and accounts">
        <div className="op-heading"><h3>Recent customers</h3><button type="button" onClick={()=>onOpen(group==="Applications"?"admin-reviews":group==="Signups"?"admin-leads":"admin-customers")}>{group==="Applications"?"Review queue":group==="Signups"?"Leads":"Directory"} <ArrowUpRight size={15}/></button></div>
        <div className="op-pills">{(["Customers","Applications","Signups"] as const).map(name=><button type="button" key={name} aria-pressed={group===name} onClick={()=>setSelected(name)}>{name}</button>)}</div>
        <p className="op-caption">{group==="Customers"?"Latest customer accounts by join date":group==="Applications"?"Rental and rent-to-own submissions":"All new accounts in the last 7 days"}</p>
        <RecordList key={group} rows={people} avatars empty={group==="Customers"?"No customers have been approved or converted yet. New registrations appear under Signups.":group==="Signups"?"No new signups in the last 7 days.":"No submitted applications."}/>
      </section>
      <section className="op-panel" ref={queue} tabIndex={-1} aria-label="Items to follow up">
        <div className="op-heading"><h3>Needs attention</h3><span className="op-counter">{filtered.length}</span></div>
        <div className="op-pills">{(["All","Payments","Returns","Reviews"] as const).map(tab=>
          <button key={tab} type="button" aria-pressed={filter===tab||(tab==="Payments"&&filter==="Past due")||(tab==="Returns"&&filter==="Late returns")} onClick={()=>setFilter(tab)}>{tab}</button>)}</div>
        <div className="op-caption">{filter==="Past due"||filter==="Late returns" ? <button type="button" onClick={()=>setFilter(filter==="Past due"?"Payments":"Returns")}>{filter} only · Clear filter ×</button>:
          filter==="Payments" ? "Rent-to-own balances use reconciled reports only." :
          filter==="Returns" ? "Vehicles out, sorted by return deadline" :
          filter==="Reviews" ? "Signed applications, reservations and transaction reviews" : "Overdue items first, then upcoming deadlines"}</div>
        <RecordList key={filter} rows={filtered} empty={(filter==="All"||filter==="Payments"||filter==="Past due") && (ledger.isError||!reports)?"Payment data is pending or unavailable.":filter==="Payments"&&!verified?"No reconciled payments or pending payment tasks.":filter==="Returns"?"No outstanding vehicle returns.":"No open items in this view."}/>
        {(filter==="Payments"||filter==="Past due"||filter==="All") && !!reports && <div className="op-note">
          <button type="button" onClick={()=>nextReview!=null ? payment(nextReview) : onOpen("admin-customers")}>
            {countReview?countReview+" payment "+(countReview===1?"report needs":"reports need")+" verification":verified?"View payment history":"Review rent-to-own payment records"} <ChevronRight size={14}/>
          </button>
        </div>}
      </section>
    </div>
    <section className="op-fleet"><div className="op-heading"><h3>Fleet today</h3><button onClick={()=>onOpen("admin-fleet")}>Open fleet <ArrowUpRight size={15}/></button></div>
      <div className="op-strip">
        <button onClick={()=>onOpen("admin-fleet")}><strong>{data.fleet.total}</strong>Tracked vehicles</button>
        <button onClick={()=>onOpen("admin-fleet")}><strong>{data.fleet.available}</strong>Available</button>
        <button onClick={()=>onOpen("admin-operations")}><strong>{data.fleet.reserved}</strong>Reserved</button>
        <button onClick={()=>show("Returns")}><strong>{data.rentals.length}</strong>Vehicles out</button>
        <button onClick={()=>onOpen("admin-maintenance")}><strong>{data.fleet.service}</strong>Service or inspection</button>
      </div>
    </section>
    <section className="op-quick"><h3>Quick access</h3><div>{quick.map(([id,label,Icon])=><button type="button" key={id} onClick={()=>onOpen(id)}><Icon size={16}/>{label}</button>)}</div></section>
  </div>;
}
