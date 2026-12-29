import {methodLabel} from "@shared/pickupPayments";
import { CustomerTrustScorePanel } from "@/components/TrustScorePanel";
import DashboardShell from "@/components/DashboardShell";
import { ArrowRight, CreditCard, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

const statusLabel: Record<string, string> = {
  pending: "Awaiting payment review", authorized: "Authorization recorded (not a settled payment)",
  paid: "Payment recorded", failed: "Payment failed", refunded: "Refund recorded",
  manual_review: "Team review required", not_required: "No payment required",
};
export default function Payments() {
  const query = trpc.transactions.paymentDashboard.useQuery(undefined, { refetchOnWindowFocus: true });
  const data = query.data;
  const membership = trpc.creditBuilder.status.useQuery(undefined, { retry:false, refetchOnWindowFocus:true });
  return <DashboardShell title="Payments">
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-2xl font-bold text-black">Payments & Credit Builder</h2><p className="mt-1 text-sm text-gray-500">Manage your payment authorizations and keep track of your DreamCarz records.</p></div>
        <Link href="/dashboard/support" className="text-sm font-semibold underline underline-offset-4">Payment help</Link>
      </section>
      {membership.data?.enrolled && <p className="rounded-xl border border-stone-200 bg-white p-4 text-sm"><strong>Credit Builder enrollment confirmed.</strong> Your eligible new deposits are $100 lower. Existing quotes and requested holds stay the same. Credit reporting requires separate consent.</p>}
      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-lg border border-gray-200 bg-white p-5"><CreditCard size={20} className="mb-3 text-[#a8832d]"/><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Online checkout</p><h3 className="mt-2 font-bold">{data ? data.checkoutConfigured ? "Secure CoCard checkout configured" : "Payment setup pending" : "Checking availability"}</h3><p className="mt-2 text-sm leading-6 text-gray-600">When the team has approved your transaction for checkout, complete the secure payment step using CoCard. Card details stay with the gateway.</p></article>
        <article className="rounded-lg border border-[#ded8cf] bg-[#f8f7f1] p-5"><ShieldCheck size={20} className="mb-3 text-[#a8832d]"/><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">External credit reporting</p><h3 className="mt-2 font-bold">Pending approval</h3><p className="mt-2 text-sm leading-6 text-gray-600">We are preparing the credit reporting service. Payments do not currently appear on credit bureau files through DreamCarz. Your regular transactions are separate.</p><Link href="/credit-builder" className="mt-3 inline-flex items-center gap-2 text-xs font-semibold underline">Request program details <ArrowRight size={13}/></Link></article>
      </section>
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold">Your transaction payment records</h3>
        <p className="mt-1 text-sm text-gray-500">Payment status is drawn from your actual account. An authorization hold is not a payment receipt.</p>
        {query.isLoading && <p className="mt-4 text-sm text-gray-500" role="status">Loading payment records…</p>}
        {query.isError && <div role="alert" className="mt-4 text-sm text-red-700">Payment records could not be loaded. <button className="underline" onClick={() => void query.refetch()}>Try again</button></div>}
        {data && !query.isError && (data.transactions.length ? <div className="mt-4 divide-y border-y">{data.transactions.map(row => <article key={row.reference} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h4 className="font-semibold">{row.vehicleName}</h4><p className="mt-1 text-xs text-gray-500">{row.reference} · {row.transactionType} · Updated {new Date(row.updatedAt).toLocaleDateString()}</p><p className="mt-2 text-sm font-medium">{statusLabel[row.paymentStatus] ?? row.paymentStatus.replaceAll("_"," ")}</p></div>
          <Link href={`/dashboard/transactions?ref=${encodeURIComponent(row.reference)}`} className={row.canContinueCheckout ? "inline-flex items-center gap-2 self-start rounded bg-black px-4 py-3 text-xs font-semibold text-white" : "inline-flex items-center gap-2 self-start py-2 text-xs font-semibold underline"}>{row.canContinueCheckout ? "Continue secure checkout" : "View transaction"} <ArrowRight size={14}/></Link>
        </article>)}</div> : <div className="mt-4 rounded bg-[#f8f8f5] p-4"><p className="text-sm text-gray-600">There are no vehicle transactions on this account yet.</p><Link href="/fleet" className="mt-2 inline-flex text-sm font-semibold underline">Browse vehicles</Link></div>)}
      </section>
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold">Rent-to-own security deposit</h3>
        {data?.deposit?.depositConsentAt && <p className="mt-2 text-sm font-semibold">Requested hold of {"$" + ((data.deposit.depositAmountCents ?? 30000) / 100)}{data.deposit.depositAmountCents === 20000 ? " with the $100 Credit Builder reduction" : ""}</p>}
        <p className="mt-2 text-sm leading-6 text-gray-600">{data?.deposit?.pickupDepositMethod ? "$"+((data.deposit.depositAmountCents ?? 30000)/100)+" via "+methodLabel(data.deposit.pickupDepositMethod)+(data.deposit.pickupDepositReceivedAt?" · Received":" · Due at pickup. Wait for staff instructions.") : data?.deposit?.depositHoldVerifiedAt ? `Authorization previously recorded on ${new Date(data.deposit.depositHoldVerifiedAt).toLocaleDateString()}. This is not proof of an active hold or a settled payment.` : data?.deposit?.depositConsentAt ? "Your authorization request has been recorded. Complete the protected onboarding workflow or contact the team for the next step." : "Your deposit is handled separately within the rent-to-own application."}</p>
        <Link href="/dashboard/rent-to-own-application" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline">Open rent-to-own application <ArrowRight size={14}/></Link>
      </section>
      <CustomerTrustScorePanel/>
    </div>
  </DashboardShell>;
}
