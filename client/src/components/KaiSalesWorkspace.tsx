import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { CalendarCheck, MessageSquare, ShieldCheck, Users } from "lucide-react";
import { KAI_BOOKING_URL, kaiIntroduction, kaiPreviewReply, type KaiReply } from "../../../shared/kaiSales";

type Message = { sender: "Kai" | "Test prospect"; text: string };
const panel = "border border-[#ded8cf] bg-white p-5 sm:p-6";

export default function KaiSalesWorkspace() {
  const directory = trpc.metaLeadAds.adminLeadDirectory.useQuery(undefined, { refetchOnWindowFocus: true });
  const records = directory.data ?? [];
  const [messages, setMessages] = useState<Message[]>([{ sender: "Kai", text: kaiIntroduction("Alex") }]);
  const [input, setInput] = useState("");
  const [disposition, setDisposition] = useState<KaiReply["disposition"]>("continue");
  const [paused, setPaused] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const prospect = records.find(record => record.id === selected);
  const filtered = records.filter(record => [record.contactName, record.interest].some(value => (value ?? "").toLowerCase().includes(search.toLowerCase())));
  const frozen = paused || disposition === "opt_out" || disposition === "handoff";
  function reply() {
    const value = input.trim();
    if (!value || frozen) return;
    const response = kaiPreviewReply(value);
    setMessages(existing => [...existing, { sender: "Test prospect", text: value }, { sender: "Kai", text: response.text }]);
    setDisposition(response.disposition);
    setInput("");
  }
  return <div className="space-y-6">
    <section className="rounded-sm border border-[#ded8cf] bg-[#0b0d0e] p-6 text-white">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#cfad58]">DreamCarz Sales Assistant</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h3 className="text-3xl font-bold">Kai command center</h3><span className="border border-amber-400/50 px-3 py-1 text-xs text-amber-200">TEST MODE · NO SMS DELIVERY</span></div>
      <p className="mt-3 max-w-2xl text-sm text-white/70">Preview lead follow-ups and appointment conversations before connecting a two-way messaging provider. This workspace does not send texts, book appointments or change lead status.</p>
    </section>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className={panel}><Users size={19} className="text-[#a8832d]"/><p className="mt-3 text-2xl font-bold">{directory.isSuccess ? records.length : "—"}</p><p className="text-sm text-gray-600">CRM lead records</p></div>
      <div className={panel}><MessageSquare size={19} className="text-[#a8832d]"/><p className="mt-3 text-2xl font-bold">Disconnected</p><p className="text-sm text-gray-600">SMS provider</p></div>
      <div className={panel}><ShieldCheck size={19} className="text-[#a8832d]"/><p className="mt-3 text-2xl font-bold">Off</p><p className="text-sm text-gray-600">Live outreach</p></div>
    </div>
    <div className="grid gap-6 xl:grid-cols-2">
      <section className={panel}>
        <h3 className="text-lg font-bold">Conversation simulator</h3><p className="mt-1 text-sm text-gray-500">Synthetic prospect only. Responses use approved program information and simple rules, not a live AI model.</p>
        <div className="mt-4 max-h-[420px] min-h-[240px] space-y-3 overflow-auto bg-[#f7f6f3] p-4" aria-live="polite">{messages.map((message,i)=><div key={i} className={message.sender==="Kai"?"mr-8 border border-[#ded8cf] bg-white p-3":"ml-8 bg-[#233b50] p-3 text-white"}><p className="mb-1 text-xs font-bold">{message.sender}</p><p className="break-words text-sm leading-6">{message.text}</p></div>)}</div>
        <form className="mt-4 flex gap-2" onSubmit={event=>{event.preventDefault();reply();}}>
          <input aria-label="Simulated prospect message" value={input} onChange={e=>setInput(e.target.value)} disabled={frozen} maxLength={500} placeholder="Ask about credit, down payment or appointments" className="min-w-0 flex-1 border border-gray-300 px-3 py-2 text-sm"/>
          <button disabled={frozen || !input.trim()} type="submit" className="bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Simulate</button>
        </form>
        <p className="mt-3 text-sm font-medium" role="status">{paused ? "Simulation paused" : disposition==="opt_out" ? "Opted out — conversation stopped" : disposition==="handoff" ? "Staff takeover required — automated replies stopped" : disposition==="booking" ? "Booking link offered — no appointment created" : "Simulation ready"}</p>
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={()=>setPaused(v=>!v)} className="border px-3 py-2 text-sm font-semibold">{paused?"Resume simulation":"Pause simulation"}</button><button type="button" onClick={()=>{setMessages([{sender:"Kai",text:kaiIntroduction("Alex")}]);setInput("");setDisposition("continue");setPaused(false);}} className="border px-3 py-2 text-sm font-semibold">Reset test</button></div>
      </section>
      <section className={panel}>
        <h3 className="text-lg font-bold">Lead follow-up preview</h3><p className="mt-1 text-sm text-gray-500">Read-only CRM view. Selecting a lead does not indicate consent or authorize outreach.</p>
        {directory.isError && <p role="alert" className="mt-3 text-sm text-red-700">Could not load CRM records. <button type="button" className="underline" onClick={()=>void directory.refetch()}>Retry</button></p>}
        <input aria-label="Search lead previews" value={search} onChange={e=>setSearch(e.target.value)} className="mt-4 w-full border p-3 text-sm" placeholder="Search name or interest"/>
        <div className="mt-3 max-h-60 overflow-auto border" role="list">{filtered.map(lead=><button type="button" key={lead.id} onClick={()=>setSelected(lead.id)} className={"block w-full border-b p-3 text-left text-sm hover:bg-gray-50 "+(selected===lead.id?"bg-[#fbf4df]":"")}><span className="font-semibold">{lead.contactName||"Unnamed lead"}</span><span className="ml-2 text-xs text-gray-500">{lead.interest||"Interest not recorded"}</span></button>)}{!filtered.length && <p className="p-3 text-sm text-gray-500">{directory.isLoading?"Loading leads…":"No leads found."}</p>}</div>
        <div className="mt-4 border bg-[#f7f6f3] p-4"><p className="text-xs font-bold uppercase text-gray-600">Draft only</p><p className="mt-2 text-sm leading-6">{prospect?kaiIntroduction(prospect.contactName||"there"):"Select a lead to preview a personalized introduction."}</p><p className="mt-2 text-xs text-gray-500">Consent must be verified separately before any outbound message.</p></div>
        <a href={KAI_BOOKING_URL} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold underline"><CalendarCheck size={16}/> Open customer booking page</a>
      </section>
    </div>
    <section className={panel}><h3 className="text-lg font-bold">Launch requirements</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-600"><li>Connect a supported two-way SMS provider and verify inbound delivery.</li><li>Store explicit contact consent, opt-outs and conversation history on the server.</li><li>Connect appointment availability, reminders, staff alerts and manual takeover.</li><li>Test with an authorized test number before enabling real outreach.</li></ul></section>
  </div>;
}
