import { getPaymentProviderStatus, postGateway } from "./paymentProvider";
import { isVerifiedRentToOwnHold, verifiedInsuranceVaultId } from "./rentToOwnDepositVerification";

export const RTO_SECURITY_DEPOSIT_CENTS = 30000;

function productSecurityKey() {
  return process.env.COCARD_RTO_DEPOSIT_PRODUCT_SECURITY_KEY ||
    (process.env.COCARD_RTO_USE_EXISTING_KEY === "true" ? process.env.COCARD_QUERY_SECURITY_KEY : undefined);
}

export function rentToOwnDepositReady() {
  // A dedicated product-capable key and deliberate enablement are required.
  return process.env.COCARD_RTO_DEPOSIT_ENABLED === "true" &&
    Boolean(productSecurityKey()) &&
    getPaymentProviderStatus().configured;
}

export async function createRentToOwnDepositProduct(sku: string) {
  const securityKey = productSecurityKey();
  if (!securityKey || !rentToOwnDepositReady()) return false;
  const result = await postGateway({
    security_key: securityKey,
    products: "add_product",
    product_sku: sku,
    product_description: "DreamCarz $300 rent-to-own security authorization",
    product_cost: "300.00",
    product_currency: "USD",
    product_tax_amount: "0.00",
    product_discount_amount: "0.00",
  });
  // Do not accept a duplicate SKU as proof of the intended price.
  return result?.response === "1";
}

export async function verifyRentToOwnHold(transactionId: string, sku: string) {
  const securityKey = process.env.COCARD_QUERY_SECURITY_KEY;
  if (!securityKey) return { verified: false, vaultId: null };
  try {
    const response = await fetch("https://secure.cocardgateway.com/api/query.php", {
      method: "POST",
      headers: {"content-type": "application/x-www-form-urlencoded"},
      body: new URLSearchParams({security_key: securityKey, transaction_id: transactionId}),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return { verified: false, vaultId: null };
    const xml = await response.text();
    return { verified: isVerifiedRentToOwnHold(xml, transactionId, sku), vaultId: verifiedInsuranceVaultId(xml, transactionId, sku) };
  } catch { return { verified: false, vaultId: null }; }
}
