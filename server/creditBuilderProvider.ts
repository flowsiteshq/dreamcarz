// DreamCarz hosted-enrollment adapter contract. Do not point this at a bureau
// furnishing endpoint. SSN entry, identity matching and consent occur off-site.
export const CREDIT_BUILDER_TERMS = "hosted-enrollment-v1";
export type EnrollmentSource = "rental" | "rent_to_own";
type Config = { origin: string; key: string };

export function enrollmentConfig(): Config | null {
  const key = process.env.CREDIT_BUILDER_ENROLLMENT_KEY?.trim();
  const origin = process.env.CREDIT_BUILDER_ENROLLMENT_ORIGIN?.trim();
  if (process.env.CREDIT_BUILDER_ENROLLMENT_APPROVED !== "true" || !origin || !key || key.length < 32) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || origin !== url.origin || url.port || !url.hostname.includes(".")) return null;
    return { origin, key };
  } catch { return null; }
}

async function exchange(config: Config, path: "/v1/sessions" | "/v1/status", input: Record<string, unknown>) {
  const response = await fetch(config.origin + path, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + config.key },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Enrollment unavailable");
  }
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("Invalid enrollment reply");
  return result as Record<string, unknown>;
}

export async function openHostedEnrollment(config: Config, reference: string, applicationType: EnrollmentSource) {
  const result = await exchange(config, "/v1/sessions", {
    reference, applicationType, program: "credit_builder", mode: "live",
    requireFullSsn: true, requireIdentityMatch: true, requireReportingConsent: true,
    consentVersion: CREDIT_BUILDER_TERMS,
  });
  if (result.reference !== reference || result.mode !== "live" || typeof result.url !== "string") throw new Error("Unavailable");
  const url = new URL(result.url);
  // The adapter issues a single-use URL. No arbitrary provider fields or account identifiers in the redirect.
  if (url.origin !== config.origin || url.username || url.password || url.search || url.hash ||
      !/^\/enroll\/[A-Za-z0-9_-]{32,256}$/.test(url.pathname)) throw new Error("Invalid link");
  return url.href;
}

export async function verifyHostedEnrollment(config: Config, reference: string) {
  const result = await exchange(config, "/v1/status", { reference, program: "credit_builder", mode: "live" });
  return result.reference === reference && result.mode === "live" && result.program === "credit_builder" &&
    result.status === "enrolled" && result.fullSsnVerified === true && result.identityMatched === true &&
    result.reportingConsent === true && result.consentVersion === CREDIT_BUILDER_TERMS;
}
