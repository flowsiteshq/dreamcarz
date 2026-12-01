import DashboardShell from "@/components/DashboardShell";
import { Link } from "wouter";

export default function MembershipPage() {
  return (
    <DashboardShell title="Membership support">
      <section className="mx-auto max-w-2xl space-y-4 bg-white p-6 sm:p-8">
        <h2 className="font-display text-3xl font-bold">Existing memberships</h2>
        <p>Review your billing in Payments or contact DreamCarz for help with your current plan.</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/dashboard/payments" className="font-semibold underline">View payments</Link>
          <Link href="/dashboard/support" className="font-semibold underline">Contact support</Link>
        </div>
      </section>
    </DashboardShell>
  );
}
