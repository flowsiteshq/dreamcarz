function field(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`, "i"))?.[1]?.trim();
}

/** Accept only a pending, successful, exact-dollar auth for this unique checkout item. */
export function isVerifiedRentToOwnHold(xml: string, transactionId: string, sku: string) {
  const transactions = [...xml.matchAll(/<transaction>([\s\S]*?)<\/transaction>/gi)];
  if (transactions.length !== 1) return false;
  const row = transactions[0][1];
  if (field(row, "transaction_id") !== transactionId || field(row, "condition") !== "pending" || field(row, "currency") !== "USD") return false;
  const products = [...row.matchAll(/<product>([\s\S]*?)<\/product>/gi)];
  if (products.length !== 1 || field(products[0][1], "sku") !== sku ||
      Number(field(products[0][1], "quantity")) !== 1) return false;
  const actions = [...row.matchAll(/<action>([\s\S]*?)<\/action>/gi)].map(match => match[1]);
  const successful = actions.filter(action => field(action, "success") === "1");
  const auths = successful.filter(action => field(action, "action_type") === "auth");
  if (auths.length !== 1 || successful.some(action => ["sale", "capture", "void", "refund", "settle"].includes(field(action, "action_type") || ""))) return false;
  return Number(field(auths[0], "amount")) === 300 && Boolean(field(row, "authorization_code"));
}

