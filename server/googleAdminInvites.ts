import { eq } from "drizzle-orm";
import { adminAccessRequests, googleOAuthIdentities, userCredentials, users } from "../drizzle/schema";
import { getDb } from "./db";

// Production operator configuration only. Never infer authorization from a public access request.
function invites() {
  const emails = (process.env.DREAMCARZ_GOOGLE_ADMIN_INVITES || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!emails.length || emails.length > 2 || emails.some(s => !/^[a-z0-9.]+@gmail\.com$/.test(s))) return [];
  return [...new Set(emails)];
}

type Identity = { emailAtLink: string; googleSubject: string };
type Account = { id: number; email: string | null; loginMethod: string | null; role: string };
export function invitationDecision(email: string, account: Account, identity: Identity | undefined,
  passwordExists: boolean, decisions: string[], verified?: { userId: number; subject: string }) {
  if (decisions.some(status => status === "restricted" || status === "denied")) return "restricted";
  if (decisions.includes("approved")) return account.role === "admin" ? "active" : "previously reviewed";
  if (account.email?.toLowerCase() !== email || account.loginMethod !== "google" || passwordExists ||
      !identity?.googleSubject || identity.emailAtLink.toLowerCase() !== email ||
      (verified && (verified.userId !== account.id || verified.subject !== identity.googleSubject))) return "needs verification";
  return account.role === "admin" ? "active" : "grant";
}

async function reconcile(email: string, verified?: { userId: number; subject: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async tx => {
    const matches = await tx.select().from(users).where(eq(users.email,email)).limit(2).for("update");
    if (!matches.length) return "awaiting Google sign-in";
    if (matches.length !== 1) return "duplicate accounts";
    const [account] = matches;
    const [identity] = await tx.select().from(googleOAuthIdentities).where(eq(googleOAuthIdentities.userId,account.id)).limit(1).for("update");
    const passwords = await tx.select({id:userCredentials.id}).from(userCredentials).where(eq(userCredentials.userId,account.id)).limit(1).for("update");
    const history = await tx.select({status:adminAccessRequests.status}).from(adminAccessRequests).where(eq(adminAccessRequests.email,email)).for("update");
    const decision = invitationDecision(email,account,identity,!!passwords.length,history.map(r=>r.status),verified);
    if (decision !== "grant") return decision;
    const audit = {status:"approved" as const,reviewedAt:new Date(),reviewNote:"One-time operator invitation claimed by verified Google account " + account.id};
    if (history.length) await tx.update(adminAccessRequests).set(audit).where(eq(adminAccessRequests.email,email));
    else await tx.insert(adminAccessRequests).values({...audit,email,name:account.name?.slice(0,160) || email,reason:"DreamCarz operations and lead processing"});
    await tx.update(users).set({role:"admin"}).where(eq(users.id,account.id));
    return "activated";
  });
}

export async function checkGoogleAdminInvites(verified?: {email:string; userId:number; subject:string}) {
  for (const [index,email] of invites().entries()) {
    if (verified && verified.email.trim().toLowerCase() !== email) continue;
    try {
      const status = await reconcile(email,verified);
      console.info("[StaffInvite]",index+1,status);
    } catch {
      console.error("[StaffInvite]",index+1,"review failed");
    }
  }
}
