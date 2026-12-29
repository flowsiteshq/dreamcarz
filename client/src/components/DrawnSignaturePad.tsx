import { useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { SIGNATURE_MAX_POINTS, validDrawnSignature, type DrawnSignature, type SignaturePoint } from "@shared/drawnSignature";

export function DrawnSignaturePad({value,onChange,disabled=false}:{value:DrawnSignature;onChange:(value:DrawnSignature)=>void;disabled?:boolean}) {
  const drawing=useRef<number|null>(null);
  const strokes=useRef(value);
  if(drawing.current===null) strokes.current=value;
  const point=(e:React.PointerEvent<SVGSVGElement>):SignaturePoint=>{
    const r=e.currentTarget.getBoundingClientRect();
    return [Math.round(Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000))),Math.round(Math.max(0,Math.min(500,(e.clientY-r.top)/r.height*500)))];
  };
  const update=(next:DrawnSignature)=>{strokes.current=next;onChange(next)};
  const end=(e:React.PointerEvent<SVGSVGElement>)=>{if(drawing.current===e.pointerId){drawing.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}};
  return <div className="space-y-2">
    <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">Draw your signature</p><span className="text-xs text-gray-600">{validDrawnSignature(value)?"Signature ready":"Use your finger, stylus or mouse"}</span></div>
    <svg aria-label="Signature drawing area" role="img" viewBox="0 0 1000 500" className="block w-full rounded-xl border-2 border-gray-300 bg-white select-none" style={{touchAction:"none",cursor:disabled?"default":"crosshair",aspectRatio:"2 / 1"}}
      onPointerDown={e=>{if(disabled||drawing.current!==null||e.button!==0||strokes.current.length>=100||strokes.current.flat().length>=SIGNATURE_MAX_POINTS)return;e.preventDefault();drawing.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);update([...strokes.current,[point(e)]])}}
      onPointerMove={e=>{if(disabled||drawing.current!==e.pointerId)return;e.preventDefault();if(strokes.current.flat().length>=SIGNATURE_MAX_POINTS)return;const next=strokes.current.slice();const last=next[next.length-1];const p=point(e);if(last[last.length-1][0]===p[0]&&last[last.length-1][1]===p[1])return;next[next.length-1]=[...last,p];update(next)}}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={e=>{if(drawing.current===e.pointerId)drawing.current=null}}>
      <line x1="35" y1="410" x2="965" y2="410" stroke="#d1d5db" strokeWidth="2" strokeDasharray="9 9"/>
      {value.map((s,i)=>s.length===1?<circle key={i} cx={s[0][0]} cy={s[0][1]} r="4" fill="#111827"/>:<polyline key={i} points={s.map(p=>p.join(",")).join(" ")} fill="none" stroke="#111827" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    <div className="flex justify-end gap-3"><button type="button" disabled={disabled||!value.length} onClick={()=>{drawing.current=null;update(value.slice(0,-1))}} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Undo stroke</button><button type="button" disabled={disabled||!value.length} onClick={()=>{drawing.current=null;update([])}} className="rounded-lg border px-4 py-2 text-sm font-semibold text-[#ad102b] disabled:opacity-40">Clear signature</button></div>
    <p className="text-xs text-gray-500">You can scroll outside the signature box. Clear or undo to sign again before submitting.</p>
  </div>;
}

export function SignedAgreementDownload({id,application=false}:{id:number;application?:boolean}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const link=trpc.transactions.getRecordLink.useMutation();
  const download=async()=>{setError("");setBusy(true);try{const result=await link.mutateAsync({recordType:application?"application_agreement":"agreement",id});window.location.assign(result.url)}catch{setError("Unable to open the secure copy. Try again from My Records.")}finally{setBusy(false)}};
  return <div className="mt-3"><button type="button" disabled={busy} onClick={()=>void download()} className="rounded-full bg-[#ad102b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Opening secure copy…":"Download signed agreement"}</button>{error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}</div>;
}
