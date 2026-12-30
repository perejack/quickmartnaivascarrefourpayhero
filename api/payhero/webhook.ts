const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function parseBody(req: any): { raw: string; json: Record<string, unknown> } {
  if (typeof req.body === "string") {
    try {
      return { raw: req.body, json: JSON.parse(req.body) };
    } catch {
      return { raw: req.body, json: {} };
    }
  }
  if (req.body && typeof req.body === "object") {
    return { raw: JSON.stringify(req.body), json: req.body };
  }
  return { raw: "", json: {} };
}

export default async function handler(req: any, res: any) {
  Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  const { json } = parseBody(req);

  // MegaPay success: TransactionCode "0" or TransactionStatus "COMPLETED"
  const txCode = String(json.TransactionCode ?? "").trim();
  const txStatus = String(json.TransactionStatus ?? "").toUpperCase();
  const isSuccess =
    txCode === "0" ||
    txStatus === "COMPLETED" ||
    txStatus === "SUCCESS" ||
    txStatus === "PAID";

  const checkoutRequestId =
    (typeof json.transaction_request_id === "string" ? json.transaction_request_id : null) ??
    (typeof json.TransactionRequestID === "string" ? json.TransactionRequestID : null) ??
    (typeof json.checkoutId === "string" ? json.checkoutId : null) ??
    (typeof json.CheckoutRequestID === "string" ? json.CheckoutRequestID : null) ??
    (typeof json.reference === "string" ? json.reference : null);

  const transactionReceipt =
    (typeof json.TransactionReceipt === "string" ? json.TransactionReceipt : null) ??
    (typeof json.MpesaReceiptNumber === "string" ? json.MpesaReceiptNumber : null) ??
    (typeof json.provider_reference === "string" ? json.provider_reference : null);

  // Hardcoded fallback for Supabase
  const DEFAULT_SUPABASE_URL = "https://mmizjhxxajhooslhyafb.supabase.co";
  const DEFAULT_SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1taXpqaHh4YWpob29zbGh5YWZiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTgzODYxNSwiZXhwIjoyMDk1NDE0NjE1fQ.JwePVNWyfBJOJARhwkf1c0Mg5BVehWLZNl6s6MbbDsw";

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_ANON_KEY;

  if (isSuccess && checkoutRequestId) {
    try {
      await fetch(
        `${supabaseUrl}/rest/v1/applications?checkout_request_id=eq.${encodeURIComponent(checkoutRequestId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            payment_status: "completed",
            mpesa_receipt: transactionReceipt,
          }),
        }
      );
    } catch (dbErr) {
      console.error("Failed to update Supabase in webhook:", dbErr);
    }
  }

  return res.status(200).json({
    received: true,
    success: isSuccess,
    checkoutRequestId,
    receipt: transactionReceipt,
  });
}
