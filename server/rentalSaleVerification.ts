import { type RentalQuoteSnapshot } from "../shared/rentalCheckout";
function field(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`, "i"))?.[1]?.trim();
}
function cents(value?: string) {
  if (!value || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [d, f = ""] = value.split(".");
  const result = Number(d) * 100 + Number(f.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}
/** Fail closed: a verified sale must belong to this exact one-use product and
 * amount. Auth-only, test, reversed, pending, unrelated and partial sales do not
 * become paid records. Capture/reversal handling remains in the review queue. */
export function verifyRentalSaleXml(xml: string, transactionId: string, quote: Pick<RentalQuoteSnapshot,"sku"|"totalDueNowCents">) {
  const transactions = Array.from(xml.matchAll(/<transaction>([\s\S]*?)<\/transaction>/gi));
  if (transactions.length !== 1) return false;
  const row = transactions[0][1];
  if (field(row, "transaction_id") !== transactionId || field(row, "currency") !== "USD" ||
      field(row, "condition")?.toLowerCase() !== "complete") return false;
  if (["1","true","yes"].includes(field(row,"test_mode")?.toLowerCase() || "")) return false;
  const products = Array.from(row.matchAll(/<product>([\s\S]*?)<\/product>/gi));
  if (products.length !== 1 || field(products[0][1],"sku") !== quote.sku ||
      field(products[0][1],"quantity") !== "1") return false;
  const actions = Array.from(row.matchAll(/<action>([\s\S]*?)<\/action>/gi)).map(m=>m[1]);
  const successful = actions.filter(a => field(a,"success") === "1");
  const sales = successful.filter(a => field(a,"action_type")?.toLowerCase() === "sale");
  if (sales.length !== 1 || successful.some(a => ["auth","capture","void","refund","credit","chargeback","return"].includes(field(a,"action_type")?.toLowerCase() || ""))) return false;
  return cents(field(sales[0], "amount")) === quote.totalDueNowCents;
}

export async function verifyRentalSale(transactionId: string, quote: RentalQuoteSnapshot) {
  const key = process.env.COCARD_QUERY_SECURITY_KEY;
  if (!key) return false;
  try {
    const response = await fetch("https://secure.cocardgateway.com/api/query.php", {
      method: "POST", headers: {"content-type":"application/x-www-form-urlencoded"},
      body: new URLSearchParams({security_key:key,transaction_id:transactionId}), signal: AbortSignal.timeout(12000),
    });
    return response.ok && verifyRentalSaleXml(await response.text(),transactionId,quote);
  } catch { return false; }
}

/** A refundable deposit must be a separate, exact, pending authorization. */
export function verifyRentalHoldXml(xml: string, transactionId: string, sku: string, amountCents: number) {
  const transactions = Array.from(xml.matchAll(/<transaction>([\s\S]*?)<\/transaction>/gi));
  if (transactions.length !== 1) return false;
  const row = transactions[0][1];
  if (field(row,"transaction_id") !== transactionId || field(row,"currency") !== "USD" || field(row,"condition") !== "pending" || !field(row,"authorization_code") || ["1","true","yes"].includes(field(row,"test_mode")?.toLowerCase()||"")) return false;
  const products=Array.from(row.matchAll(/<product>([\s\S]*?)<\/product>/gi));
  if (products.length!==1 || field(products[0][1],"sku")!==sku || field(products[0][1],"quantity")!=="1") return false;
  const successful=Array.from(row.matchAll(/<action>([\s\S]*?)<\/action>/gi)).map(m=>m[1]).filter(a=>field(a,"success")==="1");
  return successful.length===1 && field(successful[0],"action_type")?.toLowerCase()==="auth" && cents(field(successful[0],"amount"))===amountCents;
}
export async function verifyRentalHold(transactionId:string,sku:string,amountCents:number) {
  const key=process.env.COCARD_QUERY_SECURITY_KEY;
  if (!key) return false;
  try {
    const response=await fetch("https://secure.cocardgateway.com/api/query.php",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({security_key:key,transaction_id:transactionId}),signal:AbortSignal.timeout(12000)});
    return response.ok && verifyRentalHoldXml(await response.text(),transactionId,sku,amountCents);
  } catch { return false; }
}
