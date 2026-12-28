import { useId, useRef, useState } from "react";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { trpc } from "@/lib/trpc";
import {
  CREDIT_BUILDER_CONSENT, CREDIT_BUILDER_DISCOUNT_CENTS, CREDIT_BUILDER_VERSION, validLastFour,
} from "@shared/creditBuilder";

type Props = { applicationType: "rental" | "rent_to_own" };
const reduction = "$" + CREDIT_BUILDER_DISCOUNT_CENTS / 100;

export function CreditBuilderChoice({ applicationType }: Props) {
  const status = trpc.creditBuilder.status.useQuery(undefined, { retry: false, refetchOnWindowFocus: true });
  const utils = trpc.useUtils();
  const [chosen, setChosen] = useState(false);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const label = applicationType === "rent_to_own" ? "rent-to-own application" : "rental";

  async function enroll() {
    if (saving || !chosen || !field.current) return;
    if (!validLastFour(field.current.value)) {
      setMessage("Enter the last four digits of your Social Security number.");
      field.current.focus();
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      // Direct POST keeps the digits out of React Query's mutation history and draft saves.
      const request = utils.client.creditBuilder.enroll.mutate({
        applicationType, optIn:true, version:CREDIT_BUILDER_VERSION, lastFour:field.current.value,
      });
      field.current.value = "";
      const result = await request;
      if (!result.enrolled) throw new Error("Incomplete");
      await utils.creditBuilder.status.cancel();
      utils.creditBuilder.status.setData(undefined,result);
      setChosen(false);
    } catch {
      setMessage("We couldn’t confirm enrollment. Check your connection and try again, or continue at the standard deposit.");
      void status.refetch();
    } finally {
      if (field.current) field.current.value = "";
      setSaving(false);
    }
  }

  if (status.data?.enrolled) return (
    <div role="status" className="my-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
      <CheckCircle2 size={20} className="shrink-0 text-green-700" />
      <div><h4 className="text-sm font-bold">Credit Builder enrollment confirmed</h4>
        <p className="mt-1 text-sm text-stone-700">Your security deposit is {reduction} lower. Your rental rate stays the same.</p>
        <p className="mt-1 text-xs text-stone-600">Credit reporting is pending and requires separate consent.</p>
      </div>
    </div>
  );

  if (!status.data?.available) return status.isLoading ? null : (
    <div role="status" className="my-4 rounded-2xl border border-stone-200 p-4 text-sm">
      Credit Builder is temporarily unavailable. You can continue your {label} at the standard deposit.
      <button type="button" onClick={() => void status.refetch()} className="ml-2 underline">Try again</button>
    </div>
  );

  return (
    <section aria-label="Optional Credit Builder" className="my-4 rounded-2xl border border-stone-200 bg-white p-4 text-left text-stone-900 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93102b]">
        <LockKeyhole size={15} aria-hidden /> Optional Credit Builder
      </div>
      <h4 className="mt-2 text-lg font-bold">Lower your security deposit by {reduction}</h4>
      <p className="mt-1 text-sm leading-5">Join DreamCarz Credit Builder before your quote is issued or your hold is requested. You can also continue your {label} without joining or entering an SSN.</p>
      <p className="mt-2 text-sm leading-5 text-stone-600">Credit reporting is pending and requires separate consent. Joining does not authorize a credit inquiry.</p>
      {!chosen ? (
        <button type="button" aria-expanded={false} onClick={() => setChosen(true)}
          className="mt-4 rounded-full bg-[#93102b] px-5 py-3 text-sm font-semibold text-white">Join Credit Builder</button>
      ) : (
        <div className="mt-4 rounded-xl bg-[#fcf5f6] p-4 text-sm" data-private="true" data-clarity-mask="true">
          <label className="block font-semibold" htmlFor={fieldId}>Last 4 digits of your Social Security number</label>
          <input id={fieldId} ref={field} type="password" autoComplete="off" inputMode="numeric" maxLength={4}
            pattern="[0-9]{4}" placeholder="••••" disabled={saving} data-1p-ignore="true" data-lpignore="true"
            aria-describedby={fieldId+"-help"} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base tracking-widest"
            onPaste={event => {
              if (!validLastFour(event.clipboardData.getData("text"))) {
                event.preventDefault();
                event.currentTarget.value = "";
                setMessage("Paste only the last four digits.");
              }
            }}
            onDrop={event => event.preventDefault()}
            onInput={event => { event.currentTarget.value = event.currentTarget.value.replace(/[^0-9]/g,""); setMessage(""); }}
            onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); void enroll(); } }} />
          <p id={fieldId+"-help"} className="mt-2 text-xs leading-5 text-stone-600">Enter only four digits. We keep a protected match code for your account. <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="underline">Privacy policy</a></p>
          <p className="mt-3 leading-5">By selecting “Join and lower my deposit,” I agree to the following.</p>
          <p className="mt-1 leading-5">{CREDIT_BUILDER_CONSENT}</p>
          {message && <p role="alert" className="mt-3 font-semibold text-[#93102b]">{message}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" disabled={saving} onClick={() => void enroll()}
              className="rounded-full bg-[#93102b] px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? "Joining…" : "Join and lower my deposit"}</button>
            <button type="button" disabled={saving} onClick={() => {setChosen(false);setMessage("");}} className="px-2 py-3 font-semibold underline">Skip Credit Builder</button>
          </div>
        </div>
      )}
    </section>
  );
}
