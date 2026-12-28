import { charlesRentalAgreementDraft as source, containsAgreementReviewMarkers } from "./charlesRentalAgreementDraft";

// Keep Charles's imported terms and addendum intact. Only the three editor annotations
// are removed. Do not record the business decision as a lawyer's certification.
const annotations = source.content.match(/\[\[REVIEW:[^\]]+\]\]/g) ?? [];
export const dreamCarzAgreement = {
  agreementType: "rental" as const,
  version: "charles-rental-2026.12-1",
  title: source.title,
  jurisdiction: source.jurisdiction,
  content: source.content.replace(/\[\[REVIEW:[^\]]+\]\]\n\n/g, ""),
  isActive: true,
};
export function isBusinessAgreement(row: {
  agreementType: string; version: string; content: string; isActive: boolean;
  jurisdiction: string | null; title: string;
} | undefined) {
  return !!row && !!row.isActive && row.agreementType === "rental" &&
    row.version === dreamCarzAgreement.version && row.title === dreamCarzAgreement.title &&
    row.jurisdiction === dreamCarzAgreement.jurisdiction &&
    row.content === dreamCarzAgreement.content && annotations.length === 3 &&
    !containsAgreementReviewMarkers(row.content);
}

export async function installDreamCarzAgreement() {
  const {getDb} = await import("./db");
  const {agreementTemplates} = await import("../drizzle/schema");
  const {eq} = await import("drizzle-orm");
  const db = await getDb();
  if (!db || !isBusinessAgreement(dreamCarzAgreement)) throw new Error("Rental template unavailable");
  const rows = await db.select().from(agreementTemplates).where(eq(agreementTemplates.agreementType,"rental"));
  // Never overwrite an administrator's replacement, archived version, or signed document.
  if (rows.some(row => row.isActive || row.version === dreamCarzAgreement.version)) return;
  await db.insert(agreementTemplates).values(dreamCarzAgreement)
    .onDuplicateKeyUpdate({set:{version:dreamCarzAgreement.version}});
}
