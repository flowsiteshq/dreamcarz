import { useState } from "react";
import { FlaskConical, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { simulationScenarios, type SimulationScenario } from "@shared/creditReportingSimulation";

const labels: Record<SimulationScenario, string> = {
  on_time: "On-time payment", partial: "Partial payment", late: "Late payment", unpaid: "Unpaid installment",
  reversed: "Reversed settlement", disputed: "Disputed obligation", duplicate: "Duplicate record", provider_unavailable: "Provider unavailable",
};
const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function CreditReportingSimulationPanel() {
  const [scenario, setScenario] = useState<SimulationScenario>("on_time");
  const readiness = trpc.creditReportingSimulation.readiness.useQuery();
  const run = trpc.creditReportingSimulation.run.useMutation();
  const result = run.data;
  return <section className="space-y-4 rounded-xl border border-[#ded8cf] bg-white p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#a8832d]"><FlaskConical size={17}/> Reporting readiness</div><h2 className="mt-2 text-xl font-bold">Credit Builder test lab</h2></div>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">Simulation only</span>
    </header>
    <p className="text-sm leading-6 text-gray-600">Bureau access is pending. Exercise the reporting workflow using synthetic records without charging a card, using customer data, or sending anything outside DreamCarz. Mock acceptance is not bureau acceptance.</p>
    <div className="grid gap-2 sm:grid-cols-3">
      {([["CoCard hosted checkout", readiness.data?.hostedCheckoutConfigured], ["Security deposit", readiness.data?.depositConfigured], ["Insurance billing", readiness.data?.insuranceBillingConfigured]] as const).map(([label, ready]) =>
        <div key={label} className="rounded-lg border bg-[#faf9f6] p-3"><p className="text-xs text-gray-600">{label}</p><p className="mt-1 text-sm font-bold">{ready === undefined ? "Unknown" : ready ? "Configured" : "Not configured"}</p></div>)}
    </div>
    <p className="text-xs text-gray-500">Configuration status does not establish that a live charge has succeeded.</p>
    <form onSubmit={event => {event.preventDefault(); run.mutate({ scenario });}} className="flex flex-wrap items-end gap-3">
      <label className="min-w-48 flex-1 text-xs font-semibold">Test scenario<select className="mt-2 block h-10 w-full rounded border border-gray-300 bg-white px-3 text-sm" value={scenario} onChange={event => {setScenario(event.target.value as SimulationScenario); run.reset();}}>
        {simulationScenarios.map(s => <option key={s} value={s}>{labels[s]}</option>)}</select></label>
      <button disabled={run.isPending} className="h-10 rounded bg-black px-4 text-sm font-semibold text-white disabled:opacity-50">{run.isPending ? "Running…" : "Run simulation"}</button>
    </form>
    {run.error && <p role="alert" className="text-sm text-red-700">{run.error.message}</p>}
    {result && <div aria-live="polite" className="space-y-4 rounded-lg border bg-[#faf9f6] p-4">
      <div className="flex flex-wrap justify-between gap-2"><strong>{labels[result.scenario]}</strong><span className="font-medium text-amber-900">{result.state.replaceAll("_", " ")}</span></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{([["Scheduled",result.record.obligationCents],["Settled",result.record.settledCents],["Reversed",result.record.reversedCents],["Remaining",result.record.remainingCents]] as const).map(([label,value]) => <div key={label}><p className="text-xs text-gray-500">{label}</p><strong>{money(value)}</strong></div>)}</div>
      <div className="divide-y border-y">{result.steps.map(step => <div key={step.name} className="flex flex-wrap justify-between gap-2 py-2 text-xs"><span>{step.name}</span><strong>{step.status.replaceAll("_", " ")}</strong></div>)}</div>
      <details><summary className="cursor-pointer text-xs font-semibold">View synthetic internal record (not Metro 2)</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-white p-2 text-xs">{JSON.stringify(result.record,null,2)}</pre></details>
      <p className="flex items-center gap-2 text-xs font-semibold text-gray-600"><ShieldCheck size={16}/> No external submissions and no real payments changed.</p>
    </div>}
    <p className="text-xs text-gray-600">Before production reporting: verify provider eligibility, subscriber IDs, API permissions, reporting obligations, formatting and sandbox acceptance. No live-reporting toggle exists in this test lab.</p>
  </section>;
}
