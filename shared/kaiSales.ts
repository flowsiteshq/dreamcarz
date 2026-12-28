import { RTO_APPLICATION_POLICY } from "./rentalOnboarding";

export const KAI_BOOKING_URL = "https://dreamcarz.io/appointments";

export type KaiReply = { text: string; disposition: "continue" | "booking" | "handoff" | "opt_out" };

/** Rental program credit is separate from a personal credit check or credit score. */
export function rentalCreditProgramAnswer(question: string): string | null {
  const explicitProgramBenefit = /\brent with a purpose\b|\b(?:rental|program|dreamcarz|lease)\s+credits?\b(?!\s+(?:cards?|checks?|history|scores?)\b)|\brental\s+payments?\b[^.!?]{0,60}\bcredits?\b/i.test(question);
  const asksAboutPersonalCreditOrCards = /\bcredit\s*(?:cards?|checks?|history|scores?)\b|\b(?:check|run|pull)\b[^.!?]{0,30}\bcredit\b/i.test(question);
  if (asksAboutPersonalCreditOrCards && !explicitProgramBenefit) return null;
  const mentionsOfferPercentage = /\b50\s*(?:%|percent\b)/i.test(question) && /\b(?:rental|rent|payments?|program|credits?|lease)\b/i.test(question) && (!/\b(?:deposits?|down[ -]?payments?|down|up[ -]?front)\b/i.test(question) || /\bcredits?\b/i.test(question));
  const asksAboutProgramCredit = explicitProgramBenefit || mentionsOfferPercentage || /\bcredits?\s+(?:toward|towards|from)\b|\b(?:earn|earning|build|building|apply|use)\b[^.!?]{0,60}\bcredits?\b/i.test(question);
  if (!asksAboutProgramCredit) return null;
  return "Eligible rental payments may earn up to 50% as DreamCarz program credit toward a vehicle you choose when ready to lease. Your written agreement governs eligibility, qualifying payments, the amount and use of credit, vehicle availability and lease terms. Actual credit varies; this is not a promise to improve your personal credit score.";
}

export function kaiIntroduction(firstName = "there"): string {
  const name = firstName.trim().split(/\s+/)[0] || "there";
  return `Hi ${name}! I'm Kai, DreamCarz's automated appointment assistant. Are you still interested in exploring our rent-to-own vehicle program? Book a visit: ${KAI_BOOKING_URL}. Reply STOP to opt out.`;
}

/** Deterministic test-mode answers. No provider calls or external side effects. */
export function kaiPreviewReply(input: string): KaiReply {
  const text = input.trim().toLowerCase();
  if (/\b(stop|unsubscribe|cancel texts|do not contact|don't contact|remove me|no more texts|quit|end)\b/.test(text))
    return { text: "Understood. You've opted out of further messages in this simulation.", disposition: "opt_out" };
  const rentalCreditAnswer = rentalCreditProgramAnswer(text);
  if (rentalCreditAnswer && !/\b(human|representative|complaint|refund|approve|approval)\b/.test(text))
    return { text: rentalCreditAnswer, disposition: "continue" };
  if (/\b(?:deposits?|down[ -]?payments?|how\s+much\s+down|up[ -]?front)\b/.test(text))
    return { text: "Deposit required. A DreamCarz team member will confirm the final terms before you sign.", disposition: "handoff" };
  if (/\b(human|representative|complaint|refund|contract|insurance|payment|credit cards?|approve|approval|eligible|eligibility|available vehicle|availability|price|weekly|monthly)\b/.test(text))
    return { text: "A DreamCarz team member should confirm those details with you. Please call 301-772-2500 or request a visit at " + KAI_BOOKING_URL + ".", disposition: "handoff" };
  if (/\b(appointment|book|schedule|visit|tomorrow|today|reschedule)\b/.test(text))
    return { text: "Choose a location and available time at " + KAI_BOOKING_URL + ". An appointment request is subject to confirmation.", disposition: "booking" };
  if (/\b(credit|down|deposit|(?:soft|hard)[ -]+(?:checks?|inquir(?:y|ies)|pulls?))\b/.test(text))
    return { text: RTO_APPLICATION_POLICY + " Deposit required. A team member will confirm the final terms before you sign.", disposition: "continue" };
  if (/\b(address|where|location|hours)\b/.test(text))
    return { text: "Our Maryland office is at 4500 Forbes Blvd, Lanham, MD 20706. Hours: Monday–Friday 9 AM–6 PM, Saturday 9 AM–3 PM, Sunday closed.", disposition: "continue" };
  if (/\b(uber|lyft|rideshare)\b/.test(text))
    return { text: "Rideshare use depends on the vehicle, agreement, insurance and your platform's requirements. Our team can help you review options at " + KAI_BOOKING_URL + ".", disposition: "continue" };
  return { text: "Thanks for reaching out! I can help with rent-to-own program information or a visit. What would you like to know?", disposition: "continue" };
}
