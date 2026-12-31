import { RTO_DEPOSIT_CENTS } from "../shared/rentalOnboarding";

function field(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`, "i"))?.[1]?.trim();
}

// Existing agreements and authorizations may already be locked at $200.
// This validates a stored amount, never a customer-selected price.
const LEGACY_RTO_DEPOSIT_CENTS = 20_000;
export function validRentToOwnDepositCents(cents: number) {
  return cents === RTO_DEPOSIT_CENTS || cents === LEGACY_RTO_DEPOSIT_CENTS;
}

/** The checkout product and the authorization must match the same consented amount. */
export function isVerifiedRentToOwnHold(xml: string, transactionId: string, sku: string, cents: number = RTO_DEPOSIT_CENTS) {
  if (!validRentToOwnDepositCents(cents)) return false;
  const transactions = Array.from(xml.matchAll(/<transaction>([\s\S]*?)<\/transaction>/gi));
  if (transactions.length !== 1) return false;
  const row = transactions[0][1];
  if (field(row, "transaction_id") !== transactionId || field(row, "condition") !== "pending" || field(row, "currency") !== "USD") return false;
  if (/^(?:1|true|yes)$/i.test(field(row, "test_mode") ?? "")) return false;
  const products = Array.from(row.matchAll(/<product>([\s\S]*?)<\/product>/gi));
  if (products.length !== 1 || field(products[0][1], "sku") !== sku ||
      !/^1(?:\.0+)?$/.test(field(products[0][1], "quantity") ?? "")) return false;
  const actions = Array.from(row.matchAll(/<action>([\s\S]*?)<\/action>/gi)).map(match => match[1]);
  const successful = actions.filter(action => field(action, "success") === "1");
  if (successful.length !== 1 || field(successful[0], "action_type") !== "auth" || !field(row, "authorization_code")) return false;
  const amount = field(successful[0], "amount") ?? "";
  if (!/^\d+(?:\.\d{1,2}0*)?$/.test(amount)) return false;
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.slice(0, 2).padEnd(2, "0")) === cents;
}


// A vault ID is accepted only from the same independently verified authorization.
export function verifiedInsuranceVaultId(xml: string, transactionId: string, sku: string, cents: number = RTO_DEPOSIT_CENTS) {
  if (!isVerifiedRentToOwnHold(xml, transactionId, sku, cents)) return null;
  const vault = field(xml.match(/<transaction>([\s\S]*?)<\/transaction>/i)?.[1] ?? "", "customer_vault_id");
  return vault && /^[A-Za-z0-9._-]{1,160}$/.test(vault) ? vault : null;
}
