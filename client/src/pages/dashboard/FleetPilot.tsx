import { useState, type FormEvent } from "react";
import { trpc } from "@/lib/trpc";
import { calculateFleetCash, estimateFleetInventoryValue } from "@shared/fleetPilot";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dollars = (cents: number) => money.format(cents / 100);
const panel = "space-y-4 border border-[#e4dfd5] bg-white p-5 sm:p-7";
const inputStyle = "mt-1 block w-full border border-gray-300 bg-white px-3 py-2";
const buttonStyle = "border border-gray-300 px-3 py-2 text-sm font-semibold hover:bg-gray-50";

const cashFields = [
  ["rentCents", "Rental cash collected"],
  ["operatingCents", "Operating costs"],
  ["debtCents", "Debt service"],
  ["operatorFeeCents", "DreamCarz operating fee"],
  ["reserveCents", "Reserve set-aside"],
] as const;

function AmountField({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return <label className="text-sm font-medium">{label} ($)
    <input className={inputStyle} type="number" min="0" max="1000000" step="0.01"
      value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

function toCents(value: string) {
  return Math.round(Number(value) * 100);
}

const sample = {
  rentCents: "1200", operatingCents: "650", debtCents: "0", operatorFeeCents: "0", reserveCents: "200",
};

export function FundingPlanner({ investorPlanning = false, vehiclePrice, msrpCents, vehicleInventoryCents, estimatedPurchase = false }: {
  investorPlanning?: boolean;
  msrpCents?: number;
  vehicleInventoryCents?: number;
  estimatedPurchase?: boolean;
  vehiclePrice?: { value: string; onChange: (value: string) => void };
}) {
  const [capitalOverride, setCapital] = useState<string | null>(null);
  const [inventoryOverride, setInventoryOverride] = useState<string | null>(null);
  const [manualPurchase, setPurchase] = useState("");
  const purchase = vehiclePrice?.value ?? manualPurchase;
  const [financing, setFinancing] = useState("0");
  const [setup, setSetup] = useState("1000");
  const [reserve, setReserve] = useState("1500");
  const [cash, setCash] = useState(sample);
  const [contribution, setContribution] = useState("4000");
  const [fundingMode, setFundingMode] = useState<"group" | "full">("group");
  const [otherContributions, setOtherContributions] = useState("0");
  const [participantShare, setParticipantShare] = useState("100");

  const purchaseCents = toCents(purchase);
  const financingCents = toCents(financing);
  const startupCash = toCents(setup) + toCents(reserve);
  const cashNeeded = purchaseCents + startupCash - financingCents;
  const purchaseValid = purchaseCents > 0;
  const financingValid = financingCents >= 0 && financingCents <= purchaseCents;
  const useVehicleBudget = investorPlanning && purchaseValid && financingValid;
  const capital = capitalOverride ?? (useVehicleBudget ? String(cashNeeded / 100) : "16000");
  const goal = toCents(capital);
  const cashBeforePurchase = goal - startupCash;
  const capitalRemaining = goal - cashNeeded;
  const proposalInventoryCents = estimateFleetInventoryValue(goal);
  const inventory = inventoryOverride ?? String((vehicleInventoryCents ?? proposalInventoryCents) / 100);
  const inventoryCents = toCents(inventory);
  const budgetMessage = !purchaseValid
    ? "Enter the acquisition price to calculate the full cash requirement."
    : !financingValid
      ? "Enter financing proceeds between $0 and the acquisition price."
      : capitalRemaining >= 0
        ? `Cash remaining after acquisition and startup: ${dollars(capitalRemaining)}`
        : `Additional cash required: ${dollars(-capitalRemaining)}`;
  const result = calculateFleetCash({
    rentCents: toCents(cash.rentCents),
    operatingCents: toCents(cash.operatingCents),
    debtCents: toCents(cash.debtCents),
    operatorFeeCents: toCents(cash.operatorFeeCents),
    reserveCents: toCents(cash.reserveCents),
  });
  const fullFunding = investorPlanning && fundingMode === "full";
  const othersCents = investorPlanning && !fullFunding ? toCents(otherContributions) : 0;
  const memberLimit = Math.max(0, goal - othersCents);
  const memberAmount = fullFunding ? goal : toCents(contribution);
  const split = Number(participantShare);
  const splitValid = participantShare !== "" && split >= 0 && split <= 100;
  const allocation = (fullFunding || contribution !== "") && goal > 0 && othersCents >= 0 && othersCents <= goal && memberAmount >= 0 && memberAmount <= memberLimit
    ? memberAmount / goal : null;
  const poolCents = splitValid ? Math.floor(result.distributableCents * split / 100) : null;
  const memberMessage = goal <= 0
    ? "Enter a positive cash funding target to calculate the member share."
    : othersCents > goal || othersCents < 0
      ? `Enter other planned contributions between $0 and ${dollars(goal)}.`
      : allocation === null
        ? `Enter a member contribution between $0 and ${dollars(memberLimit)}.`
      : !splitValid ? "Enter a participant pool share between 0% and 100%." : null;

  return <div className="grid gap-5 xl:grid-cols-2">
    {investorPlanning && <dl aria-live="polite" className="grid gap-px border border-[#e4dfd5] bg-[#e4dfd5] sm:grid-cols-3 xl:col-span-2">
      <div className="bg-white p-5">
        <dt className="text-sm text-gray-600">Original MSRP</dt>
        <dd className="mt-1 text-xl font-bold">{msrpCents === undefined ? "Pending verification" : dollars(msrpCents)}</dd>
      </div>
      <div className="bg-white p-5">
        <dt className="text-sm text-gray-600">Confirmed contributions</dt>
        <dd className="mt-1 text-xl font-bold">Unavailable</dd>
      </div>
      <div className="bg-white p-5">
        <dt className="text-sm text-gray-600">Total planned contributions</dt>
        <dd className="mt-1 text-xl font-bold">{allocation === null ? "—" : dollars(othersCents + memberAmount)}</dd>
        <dd className="mt-1 text-sm text-gray-600">{fullFunding ? "Your full funding scenario" : "Your planned amount plus other planned amounts"}</dd>
      </div>
    </dl>}
    <section className={panel}>
      <h3 className="text-xl font-bold">Vehicle funding model</h3>
      <p className="text-sm text-gray-600">The proposal estimates $60,000 of inventory per $16,000 of cash funding. Enter acquisition and financing assumptions to calculate the cash needed.</p>
      {estimatedPurchase && <p className="text-sm text-gray-600">The starting acquisition amount uses the selected car’s estimated cash value × $16,000 ÷ $60,000. Startup costs and opening reserves are added separately. All figures are editable planning assumptions.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <AmountField label="Cash funding target" value={capital} onChange={setCapital} />
        <AmountField label="Estimated inventory value" value={inventory} onChange={setInventoryOverride} />
        <AmountField label={investorPlanning ? "Scenario acquisition price" : "Acquisition price"}
          value={purchase} onChange={vehiclePrice?.onChange ?? setPurchase} />
        <AmountField label="Acquisition financing proceeds" value={financing} onChange={setFinancing} />
        <AmountField label="Startup and servicing costs" value={setup} onChange={setSetup} />
        <AmountField label="Opening cash reserve" value={reserve} onChange={setReserve} />
      </div>
      <div className="flex flex-wrap gap-2">
        {inventoryOverride !== null && <button type="button" className={buttonStyle}
          onClick={() => setInventoryOverride(null)}>{vehicleInventoryCents === undefined ? "Use proposal ratio" : "Use vehicle estimate"}</button>}
        {useVehicleBudget && capitalOverride !== null && <button type="button" className={buttonStyle}
          onClick={() => setCapital(null)}>Use vehicle cash requirement</button>}
        {!investorPlanning && <button type="button" className={buttonStyle} onClick={() => {
          setCapital("16000");
          setInventoryOverride("");
          setPurchase("13500");
          setFinancing("0");
          setSetup("1000");
          setReserve("1500");
        }}>Load original one-car budget</button>}
      </div>
      {inventoryOverride !== null && <p className="text-xs text-gray-600">The inventory estimate has been overridden for this scenario.</p>}
      <dl aria-live="polite" className="space-y-2 bg-[#f7f6f3] p-3 text-sm">
        <div className="flex justify-between gap-3"><dt>Startup costs and opening reserve</dt><dd>{dollars(startupCash)}</dd></div>
        <div className="flex justify-between gap-3">
          <dt>{cashBeforePurchase >= 0 ? "Cash left before acquisition" : "Startup shortfall before acquisition"}</dt>
          <dd>{dollars(Math.abs(cashBeforePurchase))}</dd>
        </div>
        {inventoryCents > 0 && purchaseValid && <div className="flex justify-between gap-3">
          <dt>Estimated inventory value less acquisition price</dt><dd>{dollars(inventoryCents - purchaseCents)}</dd>
        </div>}
        {purchaseValid && financingValid && <div className="flex justify-between gap-3">
          <dt>Total cash required after financing</dt><dd>{dollars(cashNeeded)}</dd>
        </div>}
      </dl>
      <p aria-live="polite" className="text-sm font-semibold">{budgetMessage}</p>
    </section>
    <section className={panel}>
      <h3 className="text-xl font-bold">Monthly compensation illustration</h3>
      {investorPlanning && <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Funding option</legend>
        {(["group", "full"] as const).map(mode => <label key={mode}
          className={`flex cursor-pointer items-center gap-2 border px-3 py-3 text-sm font-semibold ${mode === fundingMode ? "border-[#a47c2b] bg-[#faf4e5]" : "border-gray-300"}`}>
          <input type="radio" name="funding-mode" checked={mode === fundingMode} onChange={() => setFundingMode(mode)} />
          {mode === "group" ? "Join group funding" : "Fund 100% yourself"}
        </label>)}
      </fieldset>}
      <p className="text-sm text-gray-600">The model pays DreamCarz an operating fee before reserves. Participants divide their share of the remaining cash in proportion to their contributions. The example starts with the full balance allocated to participants. Any separate Sparta Nation compensation is pending agreement.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {cashFields.map(([key, label]) => <AmountField key={key} label={label} value={cash[key]}
          onChange={value => setCash(current => ({ ...current, [key]: value }))} />)}
        <label className="text-sm font-medium">Participant pool share (%)
          <input className={inputStyle} type="number" min="0" max="100" step="0.01"
            value={participantShare} onChange={event => setParticipantShare(event.target.value)} />
        </label>
        {investorPlanning && !fullFunding && <AmountField label="Other participants’ planned contributions" value={otherContributions} onChange={setOtherContributions} />}
        {!fullFunding && <AmountField label="Example member contribution" value={contribution} onChange={setContribution} />}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonStyle} onClick={() => setCash(sample)}>Proposal sample month</button>
        <button type="button" className={buttonStyle} onClick={() => setCash({ ...sample, rentCents: "750" })}>Proposal slow month</button>
      </div>
      <dl aria-live="polite" className="space-y-2 bg-[#f7f6f3] p-3 text-sm">
        {investorPlanning && <div className="flex justify-between gap-3"><dt>{fullFunding ? "Your full funding amount" : "Funding target left after other planned contributions"}</dt><dd>{dollars(memberLimit)}</dd></div>}
        {investorPlanning && !fullFunding && allocation !== null && <div className="flex justify-between gap-3">
          <dt>Funding gap after your planned contribution</dt><dd>{dollars(memberLimit - memberAmount)}</dd>
        </div>}
        <div className="flex justify-between gap-3"><dt>Cash available to distribute</dt><dd className="font-bold">{dollars(result.distributableCents)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Gap against costs and planned reserve</dt><dd>{dollars(result.reserveFundingGapCents)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Cash allocated to participants</dt><dd>{poolCents === null ? "—" : dollars(poolCents)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Example member’s share of funding target</dt><dd>{allocation === null ? "—" : `${(allocation * 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`}</dd></div>
        <div className="flex justify-between gap-3"><dt>Example member payout</dt><dd>{allocation === null || poolCents === null ? "—" : dollars(Math.floor(poolCents * allocation))}</dd></div>
      </dl>
      <p aria-live="polite" className="text-sm font-semibold">{memberMessage}</p>
      <p className="text-xs text-gray-600">The funding target determines the member’s share. Monthly rental cash, costs, debt payments, fees, and reserves determine the cash available to distribute.</p>
      <p className="text-xs text-gray-600">The proposal combines costs and fees in $650. Move any fee already included there into the fee field before comparing scenarios.</p>
    </section>
  </div>;
}

function PilotReports() {
  const utils = trpc.useUtils();
  const vehicles = trpc.operations.vehiclePassports.list.useQuery();
  const reports = trpc.fleetPilot.list.useQuery();
  const record = trpc.fleetPilot.record.useMutation({
    onSuccess: () => utils.fleetPilot.list.invalidate(),
  });
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const selectedReports = reports.data?.filter(report => String(report.vehiclePassportId) === selectedVehicle) ?? [];
  const coveredDays = selectedReports.reduce((total, report) => total + report.periodDays, 0);
  const pilotNetCash = selectedReports.reduce((total, report) =>
    total + report.rentCents - report.operatingCents - report.debtCents - report.operatorFeeCents - report.reserveCents, 0);
  const rentedDays = selectedReports.reduce((total, report) => total + report.rentedDays, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const get = (name: string) => String(fields.get(name) ?? "");
    record.mutate({
      vehiclePassportId: Number(selectedVehicle),
      periodStart: get("periodStart"),
      periodDays: Number(get("periodDays")),
      rentedDays: Number(get("rentedDays")),
      rentCents: toCents(get("rentCents")),
      operatingCents: toCents(get("operatingCents")),
      debtCents: toCents(get("debtCents")),
      operatorFeeCents: toCents(get("operatorFeeCents")),
      reserveCents: toCents(get("reserveCents")),
    });
  }

  return <section className={panel}>
    <h3 className="text-xl font-bold">60-day vehicle pilot</h3>
    <p className="text-sm text-gray-600">Select an existing vehicle, confirm its rental coverage, then record its collections, costs, and rental days each week.</p>
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <label className="text-sm font-medium">Fleet vehicle
        <select className={inputStyle} required value={selectedVehicle} onChange={event => {
          setSelectedVehicle(event.target.value);
          record.reset();
        }}>
          <option value="">{vehicles.isLoading ? "Loading fleet…" : "Select a vehicle"}</option>
          {vehicles.data?.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.vehicleName}{vehicle.stockNumber ? ` · ${vehicle.stockNumber}` : ""}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium">Period start<input className={inputStyle} name="periodStart" type="date" required /></label>
      <label className="text-sm font-medium">Days covered<input className={inputStyle} name="periodDays" type="number" min="1" max="7" defaultValue="7" required /></label>
      <label className="text-sm font-medium">Days rented<input className={inputStyle} name="rentedDays" type="number" min="0" max="7" required /></label>
      {cashFields.map(([key, label]) => <label key={key} className="text-sm font-medium">{label} ($)
        <input className={inputStyle} type="number" name={key} min="0" max="1000000" step="0.01" required defaultValue="0" />
      </label>)}
      <div className="self-end sm:col-span-2">
        <button type="submit" disabled={record.isPending || !selectedVehicle} className="bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{record.isPending ? "Saving…" : "Save period"}</button>
      </div>
    </form>
    {record.isSuccess && <p role="status" className="text-sm text-emerald-800">Pilot report saved.</p>}
    {record.error && <p role="alert" className="text-sm text-red-700">{record.error.message}</p>}
    {vehicles.isError && <p role="alert" className="text-sm text-red-700">The fleet list could not be loaded.</p>}
    {reports.isError && <p role="alert" className="text-sm text-red-700">Pilot reports could not be loaded.</p>}
    {selectedVehicle && reports.isSuccess && <div className="space-y-2">
      <p className="text-sm font-semibold">{coveredDays} of 60 reporting days recorded · {rentedDays} rental days · {dollars(pilotNetCash)} net cash after reserves</p>
      {selectedReports.length ? <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-[#f7f6f3]"><tr>
            {["Period start", "Rented / covered", "Collected", "Costs", "Debt", "Operator fee", "Reserve", "Available", "Gap"].map(label =>
              <th key={label} scope="col" className="p-2">{label}</th>)}
          </tr></thead>
          <tbody>{selectedReports.map(report => {
            const result = calculateFleetCash(report);
            return <tr key={report.id} className="border-b border-gray-200">
              <th scope="row" className="p-2">{report.periodStart}</th>
              <td className="p-2">{report.rentedDays} / {report.periodDays}</td>
              {cashFields.map(([key]) => <td key={key} className="p-2">{dollars(report[key])}</td>)}
              <td className="p-2">{dollars(result.distributableCents)}</td>
              <td className="p-2">{dollars(result.reserveFundingGapCents)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div> : <p className="text-sm text-gray-600">No pilot reports for this vehicle yet.</p>}
    </div>}
  </section>;
}

export default function FleetPilot() {
  return <div className="space-y-5">
    <section className="border border-[#27251d] bg-[#0b0d0e] p-5 text-white sm:p-7">
      <h3 className="text-2xl font-bold">Sparta Nation fleet pilot</h3>
      <p className="mt-2 max-w-3xl text-sm text-white/75">Use this private workspace to test the acquisition budget, model compensation, and track an existing DreamCarz vehicle. All funding and payout figures are for internal planning.</p>
    </section>
    <FundingPlanner />
    <PilotReports />
  </div>;
}
