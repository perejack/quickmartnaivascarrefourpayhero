const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const MEGAPAY_URL = "https://megapay.co.ke/backend/v1/initiatestk";
const MEGAPAY_API_KEY = "MGPYa9kK9NEL";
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

type PhoneValidationResult = {
  isValid: boolean;
  error?: string;
  normalized?: string;
};

function validateAndNormalizePhone(phone: string | undefined | null): PhoneValidationResult {
  if (!phone || !String(phone).trim()) {
    return { isValid: false, error: "Please enter your phone number" };
  }

  const raw = String(phone).trim();
  const cleaned = raw.replace(/\D/g, "");

  if (!cleaned) {
    return { isValid: false, error: "Phone number must contain digits only" };
  }

  if (cleaned.startsWith("2540")) {
    if (cleaned.length < 13) return { isValid: false, error: `Phone number is too short (${cleaned.length}/13 digits).` };
    if (cleaned.length > 13) return { isValid: false, error: `Phone number is too long (${cleaned.length}/13 digits).` };
    const prefix = cleaned.charAt(4);
    if (prefix !== "7" && prefix !== "1") return { isValid: false, error: "Invalid phone prefix. Use 07 or 01." };
    return { isValid: true, normalized: "254" + cleaned.slice(4) };
  }

  if (cleaned.startsWith("254")) {
    if (cleaned.length === 11) return { isValid: true, normalized: cleaned };
    if (cleaned.length < 12) return { isValid: false, error: `Phone number is too short (${cleaned.length}/12 digits).` };
    if (cleaned.length > 12) return { isValid: false, error: `Phone number is too long (${cleaned.length}/12 digits).` };
    const prefix = cleaned.charAt(3);
    if (prefix !== "7" && prefix !== "1") return { isValid: false, error: "Invalid prefix after 254. Use 2547... or 2541..." };
    return { isValid: true, normalized: cleaned };
  }

  if (cleaned.startsWith("0")) {
    const secondDigit = cleaned.charAt(1);
    if (secondDigit !== "7" && secondDigit !== "1") return { isValid: false, error: "Kenyan numbers must start with 07 or 01." };
    if (cleaned.length < 10) return { isValid: false, error: `Phone number is too short (${cleaned.length}/10 digits).` };
    if (cleaned.length > 10) return { isValid: false, error: `Phone number is too long (${cleaned.length}/10 digits).` };
    return { isValid: true, normalized: "254" + cleaned.slice(1) };
  }

  if (cleaned.startsWith("7") || cleaned.startsWith("1")) {
    if (cleaned.length < 9) return { isValid: false, error: `Phone number is too short (${cleaned.length}/9 digits).` };
    if (cleaned.length > 9) return { isValid: false, error: `Phone number is too long (${cleaned.length}/9 digits).` };
    return { isValid: true, normalized: "254" + cleaned };
  }

  return { isValid: false, error: "Invalid phone format. Use 07XXXXXXXX, 01XXXXXXXX, or 254XXXXXXXXX." };
}

export default async function handler(req: any, res: any) {
  Object.entries(corsHeaders).forEach(([key, value]) => res.setHeader(key, value));

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const body = parseBody(req);

    const rawPhone =
      (typeof body.phone === "string" ? body.phone : undefined) ??
      (typeof body.phoneNumber === "string" ? body.phoneNumber : undefined) ??
      (typeof body.phone_number === "string" ? body.phone_number : undefined) ??
      (typeof body.msisdn === "string" ? body.msisdn : undefined);

    const phoneValidation = validateAndNormalizePhone(rawPhone);
    if (!phoneValidation.isValid) {
      return res.status(400).json({ success: false, message: phoneValidation.error });
    }

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: "Invalid amount" });
    }

    const referencePrefix = typeof body.referencePrefix === "string" ? body.referencePrefix : "GROUPSUPER";
    const reference =
      typeof body.reference === "string"
        ? body.reference
        : `${referencePrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const payload = {
      api_key: MEGAPAY_API_KEY,
      email: MEGAPAY_EMAIL,
      amount: String(Math.round(amount)),
      msisdn: phoneValidation.normalized!,
      reference,
    };

    const megapayRes = await fetch(MEGAPAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await megapayRes.json().catch(() => null)) as Record<string, unknown> | null;

    if (!megapayRes.ok || !data) {
      return res.status(megapayRes.status || 500).json({
        success: false,
        message: (typeof data?.message === "string" ? data.message : null) ?? "Payment initiation failed",
        raw: data,
      });
    }

    // MegaPay success: { "success": "200", "massage": "...", "transaction_request_id": "SOFTPID..." }
    const transactionId = typeof data.transaction_request_id === "string" ? data.transaction_request_id : null;
    const isSuccess = String(data.success) === "200" || Boolean(transactionId);

    if (!isSuccess || !transactionId) {
      return res.status(400).json({
        success: false,
        message: (typeof data.massage === "string" ? data.massage : null) ?? "Payment initiation failed",
        raw: data,
      });
    }

    return res.status(200).json({
      success: true,
      checkoutId: transactionId,
      checkoutRequestId: transactionId,
      reference,
      normalizedPhone: phoneValidation.normalized,
      message: typeof data.massage === "string" ? data.massage : "STK push initiated",
      raw: data,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment initiation failed";
    return res.status(500).json({ success: false, message });
  }
}
