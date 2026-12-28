import { useEffect, useRef, useState } from "react";
import { ChevronDown, CheckCircle2, LockKeyhole } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { CREDIT_BUILDER_DISCOUNT_CENTS } from "@shared/creditBuilder";

type Props = { applicationType: "rental" | "rent_to_own" };
const reduction = "$" + CREDIT_BUILDER_DISCOUNT_CENTS / 100;

export function CreditBuilderChoice({ applicationType }: Props) {
  const status = trpc.creditBuilder.status.useQuery(undefined, { retry: false, refetchOnWindowFocus: true });
  const utils = trpc.useUtils();
  const [chosen, setChosen] = useState(false);
  const [message, setMessage] = useState("");
  const opened = useRef(false);
  const start = trpc.creditBuilder.start.useMutation({
    onSuccess: () => { void utils.creditBuilder.status.invalidate(); },
    onError: () => setMessage("We couldn’t start enrollment. You can still continue your rental."),
  });
  const refresh = trpc.creditBuilder.refresh.useMutation({
    onSuccess: result => {
      if (result.enrolled) {
        start.reset();
        setMessage("");
        void utils.creditBuilder.status.invalidate();
      } else {
        setMessage("Enrollment is still pending. You can check again or continue at the standard deposit.");
      }
    },
    onError: () => setMessage("We couldn’t confirm enrollment yet. Check again before authorizing your deposit."),
  });
  const busy = start.isPending || refresh.isPending;
  useEffect(() => {
    function onFocus() {
      if (opened.current && !busy && !status.data?.enrolled) {
        opened.current = false;
        refresh.mutate();
      }
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [busy, refresh, status.data?.enrolled]);

  if (status.data?.enrolled) return (
    <div role="status" className="my-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
      <CheckCircle2 size={20} className="shrink-0 text-green-700" />
      <div><h4 className="text-sm font-bold">Credit Builder enrollment confirmed</h4>
      <p className="mt-1 text-sm text-stone-700">Your security deposit is {reduction} lower. Your rental rate stays the same.</p></div>
    </div>
  );

  const available = status.data?.available === true;
  const pending = status.data?.requested === true;
  const label = applicationType === "rent_to_own" ? "rent-to-own application" : "rental";
  return (
    <section aria-label="Optional Credit Builder" className="my-4 rounded-2xl border border-stone-200 bg-white p-4 text-left text-stone-900 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93102b]">
        <LockKeyhole size={15} aria-hidden /> Optional program
      </div>
      <h4 className="mt-2 text-base font-bold">DreamCarz Credit Builder</h4>
      <p className="mt-1 text-sm leading-5">You can continue your {label} without joining Credit Builder.</p>
      {!available ? <>
        <p className="mt-3 text-sm font-semibold">{status.isLoading ? "Checking enrollment availability…" : status.isError ? "Enrollment is temporarily unavailable." : "Enrollment is not open yet."} Standard deposits apply.</p>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-[#93102b]">How the future {reduction} deposit reduction works</summary>
          <p className="mt-2 leading-5 text-stone-600">Once enrollment opens, drivers who complete secure enrollment before their quote or deposit authorization will qualify for a {reduction} lower deposit. Expressing interest alone does not change the deposit. Credit reporting is not active yet. When available, only drivers who join will need to provide their Social Security number on the secure enrollment page.</p>
        </details>
      </> : (
        <details className="mt-4 rounded-xl bg-[#fcf5f6] p-4 text-sm" key={pending ? "pending" : "new"} open={pending || undefined}>
          <summary className="flex cursor-pointer items-center justify-between gap-2 font-bold text-[#93102b]">
            {pending ? "Check your enrollment" : "Join Credit Builder for a " + reduction + " lower deposit"} <ChevronDown size={17} aria-hidden />
          </summary>
          <p className="mt-3 leading-5">Credit Builder can report eligible payment history to credit bureaus. Review the terms on the secure enrollment page. Reporting may affect your credit, and a score increase is not guaranteed.</p>
          <p className="mt-2 leading-5">Only the enrollment provider will ask for your full Social Security number. Complete enrollment before your quote or hold is authorized to reduce your deposit by {reduction}. The rental price stays the same.</p>
          {!start.data?.url && <>
            <label className="mt-4 flex items-start gap-2 leading-5">
              <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#93102b]" checked={chosen} disabled={busy} onChange={event => setChosen(event.target.checked)} />
              I want to start optional Credit Builder enrollment.
            </label>
            <button type="button" disabled={!chosen || busy} onClick={() => {
              setMessage("");
              start.mutate({applicationType, optIn: true});
            }} className="mt-3 rounded-full bg-[#93102b] px-4 py-3 font-semibold text-white disabled:opacity-50">
              {start.isPending ? "Preparing…" : pending ? "Resume secure enrollment" : "Start secure enrollment"}
            </button>
          </>}
          {start.data?.url && <a href={start.data.url} rel="noopener noreferrer" target="_blank" onClick={() => {opened.current = true;}} className="mt-3 inline-flex rounded-full bg-[#93102b] px-4 py-3 font-semibold text-white">Open secure enrollment in a new tab</a>}
          {(pending || start.data?.url) && <button type="button" disabled={busy} onClick={() => refresh.mutate()} className="mt-3 block font-semibold underline">{refresh.isPending ? "Checking…" : "Check enrollment status"}</button>}
          {message && <p role="status" className="mt-2 leading-5">{message}</p>}
        </details>
      )}
    </section>
  );
}
