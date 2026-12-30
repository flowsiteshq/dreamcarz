import { celebrateStart } from "@/lib/startFireworks";
import "../pages/fleet.css";
import { withVehiclePreferences } from "@/lib/vehiclePreferences";
import { ComingSoonPhoto } from "@/components/ComingSoonPhoto";
import { COMING_SOON_CATEGORY_VISUALS } from "@shared/comingSoonVehicles";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  BookmarkPlus,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Mail,
  Phone,
  ShoppingBag,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";

export type InventoryVehicle = {
  id: string;
  year: number;
  make: string;
  model: string;
  color: string;
  type: string;
  image: string;
  representativeImage?: boolean;
  availability?: "confirmed" | "coming-soon";
};

type ViewState = "overview" | "rental" | "purchase" | "reserve" | "success";

type VehicleExperienceDialogProps = {
  vehicle: InventoryVehicle;
  membershipPlan?: { name: string; focus: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialView?: "overview" | "rental" | "purchase" | "reserve";
};

const inputClass =
  "h-11 w-full border border-gray-200 bg-white px-3 text-sm text-black outline-none ring-0 placeholder:text-gray-400 focus:border-black";

export function VehicleExperienceDialog({
  vehicle,
  membershipPlan,
  open,
  onOpenChange,
  initialView = "overview",
}: VehicleExperienceDialogProps) {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const handledInitialAction = useRef(false);
  const [view, setView] = useState<ViewState>("overview");
  const [submittedInquiryType, setSubmittedInquiryType] = useState<
    "rental" | "purchase" | "reserve" | null
  >(null);
  const [successRevealed, setSuccessRevealed] = useState(false);
  const [form, setForm] = useState({
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    preferredContact: "phone" as "phone" | "email",
    requestedStartDate: "",
    requestedEndDate: "",
    pickupLocation: "",
    notes: "",
  });
  const createInquiry = trpc.vehicleInquiries.create.useMutation({
    onSuccess: result => {
      setSubmittedInquiryType(result.inquiryType);
      setView("success");
    },
  });

  const fullName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const isRental = view === "rental";
  const isPurchase = view === "purchase";
  const isReserve = view === "reserve";
  const isComingSoon = vehicle.availability === "coming-soon";
  const comingSoonPhoto = Object.values(COMING_SOON_CATEGORY_VISUALS).includes(
    vehicle.image
  )
    ? ""
    : vehicle.image;
  const reserveLabel = isComingSoon
    ? `Join ${fullName} waiting list`
    : "Reserve your vehicle";

  const beginTransaction = (transactionType: "rental" | "purchase") => {
    celebrateStart();
    const plan = membershipPlan?.name.toLowerCase();
    const destination = withVehiclePreferences(
      `/dashboard/transactions?intent=${transactionType}&vehicle=${encodeURIComponent(vehicle.id)}${plan ? `&plan=${encodeURIComponent(plan)}` : ""}`,
      new URLSearchParams(window.location.search),
      transactionType === "purchase" ? "buy" : "rent"
    );
    onOpenChange(false);
    navigate(
      isAuthenticated
        ? destination
        : `/login?next=${encodeURIComponent(destination)}`
    );
  };

  useEffect(() => {
    if (!open) {
      handledInitialAction.current = false;
      setView("overview");
      return;
    }
    if (
      (initialView === "rental" || initialView === "purchase") &&
      !handledInitialAction.current
    ) {
      handledInitialAction.current = true;
      beginTransaction(initialView);
      return;
    }
    setView(initialView === "reserve" ? "reserve" : "overview");
  }, [initialView, open]);

  useEffect(() => {
    if (view !== "success") {
      setSuccessRevealed(false);
      return;
    }
    const frame = window.requestAnimationFrame(() => setSuccessRevealed(true));
    return () => window.cancelAnimationFrame(frame);
  }, [view]);

  const resetAndClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setView("overview");
      setSubmittedInquiryType(null);
      setSuccessRevealed(false);
      createInquiry.reset();
    }
    onOpenChange(nextOpen);
  };

  const submitInquiry = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isRental && !isPurchase && !isReserve) return;
    createInquiry.mutate({
      inquiryType: isRental ? "rental" : isPurchase ? "purchase" : "reserve",
      vehicleId: vehicle.id,
      vehicleName: fullName,
      contactName: form.contactName,
      contactEmail: form.contactEmail,
      contactPhone: form.contactPhone,
      preferredContact: form.preferredContact,
      requestedStartDate: isRental ? form.requestedStartDate : undefined,
      requestedEndDate: isRental ? form.requestedEndDate : undefined,
      pickupLocation: isRental ? form.pickupLocation : undefined,
      notes:
        [
          membershipPlan
            ? `Selected membership context: ${membershipPlan.name} (${membershipPlan.focus}). Membership and vehicle-specific terms remain separate.`
            : "",
          form.notes,
        ]
          .filter(Boolean)
          .join("\n") || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent showCloseButton={false} className="dc-vd">
        <button
          type="button"
          onClick={() => resetAndClose(false)}
          aria-label="Close vehicle view"
          className="dc-vd-close"
        >
          <X size={18} />
        </button>
        <div className="dc-vd-scroll" key={view}>
          {view === "overview" && (
            <div className="dc-vd-overview">
              <div className="dc-vd-photo">
                {isComingSoon ? (
                  <ComingSoonPhoto
                    src={comingSoonPhoto}
                    name={fullName}
                    className="w-full"
                  />
                ) : (
                  <>
                    <img src={vehicle.image} alt={fullName} />
                    {vehicle.representativeImage && <small className="dc-model-image">Representative image</small>}
                  </>
                )}
              </div>
              <div className="dc-vd-copy">
                <p className="dc-eyebrow">
                  {isComingSoon
                    ? "Coming Soon · waiting list"
                    : "DreamCarz confirmed inventory"}
                </p>
                <DialogTitle className="dc-title">
                  {vehicle.year} {vehicle.make} <em>{vehicle.model}</em>
                </DialogTitle>
                <DialogDescription>
                  {vehicle.type} ·{" "}
                  {vehicle.color === "To be confirmed"
                    ? "Exterior to be confirmed"
                    : vehicle.color + " exterior"}
                </DialogDescription>
                <p className="dc-vd-note">
                  {isComingSoon
                    ? "This planned vehicle is outside current inventory. Join the waiting list for updates about availability and timing."
                    : "Start a rental or purchase application. DreamCarz will confirm availability, price and final terms after reviewing your request."}
                </p>
                <div className="grid gap-3">
                  {isComingSoon ? (
                    <button
                      type="button"
                      onClick={() => setView("reserve")}
                      className="dc-btn"
                    >
                      <BookmarkPlus size={16} /> {reserveLabel}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => beginTransaction("rental")}
                        className="dc-btn"
                      >
                        <CalendarDays size={16} /> Start rental application
                      </button>
                      <button
                        type="button"
                        onClick={() => beginTransaction("purchase")}
                        className="dc-btn dc-outline"
                      >
                        <ShoppingBag size={16} /> Start purchase application
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {isReserve && (
            <div className="grid lg:grid-cols-[0.78fr_1.22fr]">
              <aside className="hidden px-10 py-12 lg:block">
                <button
                  type="button"
                  onClick={() => setView("overview")}
                  className="dc-vehicle-back"
                >
                  <ArrowLeft size={15} /> Back to vehicle
                </button>
                {isComingSoon ? (
                  <ComingSoonPhoto
                    src={comingSoonPhoto}
                    name={fullName}
                    className="mt-12 w-full"
                  />
                ) : (
                  <img
                    src={vehicle.image}
                    alt={fullName}
                    className="mt-12 w-full object-contain"
                  />
                )}
                <p className="dc-eyebrow mt-10">
                  {isComingSoon ? "Coming soon" : "Reserve request"}
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-[-0.045em]">
                  {fullName}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  Share your preferred contact details so we can follow up with
                  you about this vehicle.
                </p>
              </aside>
              <div className="dc-vd-form">
                <button
                  type="button"
                  onClick={() => setView("overview")}
                  className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black lg:hidden"
                >
                  <ArrowLeft size={15} /> Back to vehicle
                </button>
                <DialogHeader className="mt-7 text-left lg:mt-0">
                  <p className="dc-eyebrow">
                    {isComingSoon
                      ? "Vehicle waiting list"
                      : "Reserve your vehicle"}
                  </p>
                  <DialogTitle>
                    {isComingSoon
                      ? `Join the ${fullName} waiting list.`
                      : "Reserve your vehicle."}
                  </DialogTitle>
                  <DialogDescription>
                    {isComingSoon
                      ? "We’ll contact you when a suitable vehicle becomes available. Timing, availability, and final terms remain subject to confirmation."
                      : "Submit your interest and DreamCarz will follow up with you."}
                  </DialogDescription>
                </DialogHeader>
                {membershipPlan && (
                  <div className="mt-6 border-l-2 border-[#ad102b] bg-[#fceff2] px-4 py-3 text-sm leading-6 text-gray-700">
                    <strong className="text-black">
                      Your selected membership: {membershipPlan.name}
                    </strong>{" "}
                    · {membershipPlan.focus}. Membership and vehicle-specific
                    terms are reviewed separately for this{" "}
                    {isRental ? "rental" : isPurchase ? "purchase" : "reserve"}{" "}
                    request.
                  </div>
                )}
                <form onSubmit={submitInquiry} className="mt-6 grid gap-4">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm font-semibold text-black">
                      Your name
                      <input
                        required
                        value={form.contactName}
                        onChange={event =>
                          setForm({ ...form, contactName: event.target.value })
                        }
                        className={inputClass}
                        placeholder="Full name"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-black">
                      Mobile number
                      <input
                        required
                        value={form.contactPhone}
                        onChange={event =>
                          setForm({ ...form, contactPhone: event.target.value })
                        }
                        className={inputClass}
                        placeholder="(000) 000-0000"
                        type="tel"
                      />
                    </label>
                  </div>
                  <label className="grid gap-2 text-sm font-semibold text-black">
                    Email address
                    <input
                      required
                      value={form.contactEmail}
                      onChange={event =>
                        setForm({ ...form, contactEmail: event.target.value })
                      }
                      className={inputClass}
                      placeholder="you@example.com"
                      type="email"
                    />
                  </label>
                  <fieldset className="grid min-w-0 gap-2 text-sm font-semibold text-black">
                    <legend className="mb-2">Preferred contact method</legend>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        aria-pressed={form.preferredContact === "phone"}
                        onClick={() =>
                          setForm({ ...form, preferredContact: "phone" })
                        }
                        className={`inline-flex h-10 items-center gap-2 border px-4 text-sm ${form.preferredContact === "phone" ? "border-[#10151f] bg-[#10151f] text-white" : "border-gray-200 bg-white text-black"}`}
                      >
                        <Phone size={14} /> Phone
                      </button>
                      <button
                        type="button"
                        aria-pressed={form.preferredContact === "email"}
                        onClick={() =>
                          setForm({ ...form, preferredContact: "email" })
                        }
                        className={`inline-flex h-10 items-center gap-2 border px-4 text-sm ${form.preferredContact === "email" ? "border-[#10151f] bg-[#10151f] text-white" : "border-gray-200 bg-white text-black"}`}
                      >
                        <Mail size={14} /> Email
                      </button>
                    </div>
                  </fieldset>
                  {isRental && (
                    <>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="grid gap-2 text-sm font-semibold text-black">
                          Pickup date
                          <input
                            required
                            value={form.requestedStartDate}
                            onChange={event =>
                              setForm({
                                ...form,
                                requestedStartDate: event.target.value,
                              })
                            }
                            className={inputClass}
                            type="date"
                          />
                        </label>
                        <label className="grid gap-2 text-sm font-semibold text-black">
                          Return date
                          <input
                            required
                            value={form.requestedEndDate}
                            onChange={event =>
                              setForm({
                                ...form,
                                requestedEndDate: event.target.value,
                              })
                            }
                            className={inputClass}
                            type="date"
                          />
                        </label>
                      </div>
                      <label className="grid gap-2 text-sm font-semibold text-black">
                        Preferred pickup location
                        <input
                          required
                          value={form.pickupLocation}
                          onChange={event =>
                            setForm({
                              ...form,
                              pickupLocation: event.target.value,
                            })
                          }
                          className={inputClass}
                          placeholder="City, airport, or DreamCarz location"
                        />
                      </label>
                    </>
                  )}
                  <label className="grid gap-2 text-sm font-semibold text-black">
                    Anything else we should know?
                    <textarea
                      value={form.notes}
                      onChange={event =>
                        setForm({ ...form, notes: event.target.value })
                      }
                      className="min-h-24 w-full resize-y border border-gray-200 bg-white p-3 text-sm text-black outline-none placeholder:text-gray-400 focus:border-black"
                      placeholder={
                        isRental
                          ? "Rental purpose or timing notes"
                          : isPurchase
                            ? "Questions about purchase options"
                            : "Your preferred timeline or vehicle needs"
                      }
                    />
                  </label>
                  {createInquiry.error && (
                    <p role="alert" className="text-sm text-red-600">
                      {createInquiry.error.message}
                    </p>
                  )}
                  <button
                    disabled={createInquiry.isPending}
                    type="submit"
                    className="dc-btn"
                  >
                    <CarFront size={16} />{" "}
                    {createInquiry.isPending
                      ? "Sending request…"
                      : isRental
                        ? "Submit rental request"
                        : isPurchase
                          ? "Submit purchase inquiry"
                          : reserveLabel}
                  </button>
                </form>
              </div>
            </div>
          )}

          {view === "success" && (
            <div
              className="flex min-h-[560px] items-center justify-center px-8 py-16 text-center"
              aria-live="polite"
            >
              <div className="max-w-lg">
                <div
                  aria-hidden="true"
                  className={`mx-auto grid h-20 w-20 place-items-center rounded-full border border-[#f8d2db] bg-[#fceff2] text-[#ad102b] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${successRevealed ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}
                >
                  <CheckCircle2
                    className={`h-11 w-11 transition-[opacity,transform] delay-100 duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${successRevealed ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
                  />
                </div>
                <p
                  className={`mt-7 text-[11px] font-bold uppercase tracking-[0.2em] text-[#ad102b] transition-[opacity,transform] delay-75 duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${successRevealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
                >
                  {isComingSoon && submittedInquiryType === "reserve"
                    ? "Waiting-list confirmation"
                    : "Request received"}
                </p>
                <DialogTitle
                  className={`mt-3 font-display text-5xl font-bold tracking-[-0.055em] text-black transition-[opacity,transform] delay-100 duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${successRevealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
                >
                  {isComingSoon && submittedInquiryType === "reserve"
                    ? `You’re on the ${fullName} waiting list.`
                    : "Your request is in."}
                </DialogTitle>
                <DialogDescription
                  className={`mt-5 text-base leading-relaxed text-gray-600 transition-[opacity,transform] delay-150 duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${successRevealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
                >
                  {isComingSoon && submittedInquiryType === "reserve" ? (
                    "DreamCarz received your waiting-list interest. We will use your selected contact method to share an update when an appropriate vehicle-access path is available. Timing, availability, and final terms remain subject to confirmation."
                  ) : (
                    <>
                      DreamCarz received your{" "}
                      {submittedInquiryType === "rental"
                        ? "rental request"
                        : submittedInquiryType === "purchase"
                          ? "purchase inquiry"
                          : "reserve request"}{" "}
                      for the {fullName}. We will use your selected contact
                      method to confirm the next step.
                    </>
                  )}
                </DialogDescription>
                <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => resetAndClose(false)}
                    className="dc-btn"
                  >
                    Back to inventory
                  </button>
                  {submittedInquiryType === "rental" && (
                    <Link
                      href="/dashboard/rental-setup"
                      className="dc-btn dc-outline"
                    >
                      Open rental setup
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
