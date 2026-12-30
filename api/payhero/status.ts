const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const MEGAPAY_STATUS_URL = "https://megapay.co.ke/backend/v1/transactionstatus";
const MEGAPAY_API_KEY = "MGPYZMb1cdVw";
const MEGAPAY_EMAIL = "alexshawndinro@gmail.com";

function parseBody(req: { body?: unknown }): Record<string, unknown> {
  const raw = req.body;
  if (raw && typeof raw === "object" && Buffer.isBuffer(raw)) {
    try {
      const parsed = JSON.parse(raw.toString("utf-8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

function mapStatus(data: Record<string, unknown>): "paid" | "failed" | "pending" {
  // TransactionCode "0" = success. ResultCode "200" is just the API HTTP-level code, NOT the transaction result.
  const txCode = String(data.TransactionCode ?? "").trim();
  const responseCode = Number(data.ResponseCode ?? -1);
  const status = String(data.TransactionStatus ?? "").toUpperCase();

  if (txCode === "0" || status === "COMPLETED" || status === "SUCCESS" || status === "PAID") return "paid";

  if (
    txCode === "1032" || txCode === "1037" || txCode === "1" || txCode === "1025" ||
    txCode === "9999" || txCode === "2001" || txCode === "1019" || txCode === "1001" ||
    responseCode === 1032 || responseCode === 1037 ||
    status === "FAILED" || status === "CANCELLED" || status === "CANCELED"
  ) return "failed";

  return "pending";
}

export default async function handler(req: any, res: any) {
  Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const body = parseBody(req);

    const transactionId =
      (typeof body.checkoutId === "string" ? body.checkoutId : undefined) ??
      (typeof body.checkoutid === "string" ? body.checkoutid : undefined) ??
      (typeof body.checkoutRequestId === "string" ? body.checkoutRequestId : undefined) ??
      (typeof body.transaction_request_id === "string" ? body.transaction_request_id : undefined) ??
      (typeof body.reference === "string" ? body.reference : undefined);

    if (!transactionId) {
      return res.status(400).json({ status: "error", message: "Missing checkoutId / transaction_request_id" });
    }

    const payload = {
      api_key: MEGAPAY_API_KEY,
      email: MEGAPAY_EMAIL,
      transaction_request_id: transactionId,
    };

    const megapayRes = await fetch(MEGAPAY_STATUS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await megapayRes.json().catch(() => null)) as Record<string, unknown> | null;

    if (!megapayRes.ok || !data) {
      return res.status(megapayRes.status || 500).json({
        status: "error",
        message: (typeof data?.ResultDesc === "string" ? data.ResultDesc : null) ?? "Status check failed",
        raw: data,
      });
    }

    const mappedStatus = mapStatus(data);
    const success = mappedStatus === "paid";

    return res.status(200).json({
      success,
      status: mappedStatus,
      state: mappedStatus === "paid" ? "success" : mappedStatus === "failed" ? "failed" : "pending",
      resultDesc: (typeof data.ResultDesc === "string" ? data.ResultDesc : null) ?? String(data.ResponseDescription ?? ""),
      receiptNumber: typeof data.TransactionReceipt === "string" ? data.TransactionReceipt : null,
      raw: data,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Status check failed";
    return res.status(500).json({ status: "error", message });
  }
}
