import { toast } from "sonner";

// MegaPay M-Pesa Integration Service
export class MpesaService {
  static formatPhone(phone: string): string {
    let cleaned = phone.replace(/\D/g, "");
    if (cleaned.startsWith("0")) cleaned = "254" + cleaned.substring(1);
    if (cleaned.startsWith("+")) cleaned = cleaned.substring(1);
    if (!cleaned.startsWith("254")) cleaned = "254" + cleaned;
    return cleaned;
  }

  static async initiateSTKPush(
    phoneNumber: string,
    amount: number,
    applicationId: string,
    _userId: string,
    _supermarket: string,
  ): Promise<{ success: boolean; checkoutRequestId?: string; error?: string }> {
    try {
      const response = await fetch("/api/payhero/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phoneNumber,
          phoneNumber,
          amount: Math.round(Number(amount)),
          description: "Processing fee",
          reference: applicationId || `GROUPSUPER-${Date.now()}`,
          referencePrefix: "GROUPSUPER",
        }),
      });

      const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;

      if (!response.ok || !data || data.success === false) {
        console.error("MegaPay payment initiation failed:", data);
        return {
          success: false,
          error:
            (typeof data?.message === "string" ? data.message : null) ??
            "Failed to initiate payment",
        };
      }

      const checkoutId =
        (typeof data.checkoutId === "string" ? data.checkoutId : null) ??
        (typeof data.checkoutRequestId === "string" ? data.checkoutRequestId : null);

      if (!checkoutId) {
        return { success: false, error: "Payment initiated but missing checkoutId" };
      }

      toast.success("STK Push sent! Check your phone and enter PIN.");

      return {
        success: true,
        checkoutRequestId: checkoutId,
      };
    } catch (error: unknown) {
      console.error("MegaPay STK Push Error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to initiate payment",
      };
    }
  }

  static async getPaymentStatus(
    checkoutRequestId: string,
  ): Promise<"completed" | "failed" | "pending"> {
    try {
      const response = await fetch("/api/payhero/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkoutId: checkoutRequestId }),
      });

      const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;

      if (!response.ok || !data) {
        return "pending";
      }

      if (data.status === "error") {
        return "pending";
      }

      // MegaPay: TransactionCode "0" = success
      const status = String(data.status ?? data.state ?? "").toLowerCase();
      const rawStatus = String(data.rawStatus ?? "").toLowerCase();
      const resultDesc = String(data.resultDesc ?? "").toLowerCase();

      if (
        status === "paid" ||
        status === "success" ||
        status === "completed" ||
        rawStatus === "completed" ||
        rawStatus === "success" ||
        rawStatus === "paid"
      ) {
        return "completed";
      }

      if (
        status === "failed" ||
        rawStatus === "failed" ||
        rawStatus === "cancelled" ||
        rawStatus === "canceled" ||
        resultDesc.includes("cancelled by user") ||
        resultDesc.includes("canceled by user") ||
        resultDesc.includes("request cancelled") ||
        resultDesc.includes("insufficient") ||
        resultDesc.includes("wrong pin") ||
        resultDesc.includes("invalid pin")
      ) {
        return "failed";
      }

      return "pending";
    } catch {
      return "pending";
    }
  }
}
