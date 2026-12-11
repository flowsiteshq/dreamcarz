export const KAI_BOOKING_URL = "https://dreamcarz.io/appointments";

export type KaiReply = { text: string; disposition: "continue" | "booking" | "handoff" | "opt_out" };

export function kaiIntroduction(firstName = "there"): string {
  const name = firstName.trim().split(/\s+/)[0] || "there";
  return `Hi ${name}! I'm Kai, DreamCarz's automated appointment assistant. Are you still interested in exploring our rent-to-own vehicle program? Book a visit: ${KAI_BOOKING_URL}. Reply STOP to opt out.`;
}

/** Deterministic test-mode answers. No provider calls or external side effects. */
export function kaiPreviewReply(input: string): KaiReply {
  const text = input.trim().toLowerCase();
  if (/\b(stop|unsubscribe|cancel texts|do not contact|don't contact|remove me|no more texts|quit|end)\b/.test(text))
    return { text: "Understood. You've opted out of further messages in this simulation.", disposition: "opt_out" };
  if (/\b(human|representative|complaint|refund|contract|insurance|payment|approve|approval|eligible|eligibility|available vehicle|availability|price|weekly|monthly)\b/.test(text))
    return { text: "A DreamCarz team member should confirm those details with you. Please call 301-772-2500 or request a visit at " + KAI_BOOKING_URL + ".", disposition: "handoff" };
  if (/\b(appointment|book|schedule|visit|tomorrow|today|reschedule)\b/.test(text))
    return { text: "Choose a location and available time at " + KAI_BOOKING_URL + ". An appointment request is subject to confirmation.", disposition: "booking" };
  if (/\b(credit|down|deposit)\b/.test(text))
    return { text: "DreamCarz's rent-to-own program does not require a credit check. Deposit Required. Our team will confirm the amount for your selected vehicle and review the exact terms before signing.", disposition: "continue" };
  if (/\b(address|where|location|hours)\b/.test(text))
    return { text: "Our Maryland office is at 4500 Forbes Blvd, Lanham, MD 20706. Hours: Monday–Friday 9 AM–6 PM, Saturday 9 AM–3 PM, Sunday closed.", disposition: "continue" };
  if (/\b(uber|lyft|rideshare)\b/.test(text))
    return { text: "Rideshare use depends on the vehicle, agreement, insurance and your platform's requirements. Our team can help you review options at " + KAI_BOOKING_URL + ".", disposition: "continue" };
  return { text: "Thanks for reaching out! I can help with rent-to-own program information or a visit. What would you like to know?", disposition: "continue" };
}
