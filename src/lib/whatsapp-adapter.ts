/**
 * Honest WhatsApp Business Platform + Zoya Agent delivery adapter boundary.
 *
 * Zero API tokens or phone IDs are hardcoded. Until WHATSAPP_ACCESS_TOKEN and
 * WHATSAPP_PHONE_NUMBER_ID (or the external Zoya framework endpoint) are set on
 * the server, every dispatch call honestly returns WHATSAPP_NOT_CONNECTED
 * without simulating message delivery.
 */

export interface WhatsAppIntegrationHealth {
  connected: boolean;
  provider: "WhatsApp Business Platform (via Zoya)";
  reason: string;
}

export function getWhatsAppHealth(): WhatsAppIntegrationHealth {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneId) {
    return {
      connected: false,
      provider: "WhatsApp Business Platform (via Zoya)",
      reason:
        "Not connected. Missing server-side WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID (and/or external Zoya AI framework endpoint). No messages are sent or simulated.",
    };
  }
  return {
    connected: true,
    provider: "WhatsApp Business Platform (via Zoya)",
    reason: "WhatsApp Business Platform credentials detected on server.",
  };
}

export function renderAttendanceTemplate(
  template: string,
  values: {
    studentName: string;
    classLabel: string;
    date: string;
    status: string;
  }
): string {
  return template
    .replaceAll("[Student Name]", values.studentName)
    .replaceAll("[Class/Section]", values.classLabel)
    .replaceAll("[Date]", values.date)
    .replaceAll("[Status]", values.status);
}

export function isValidRecipientPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export interface DispatchWhatsAppResult {
  ok: boolean;
  code: "OK" | "INVALID_PHONE" | "WHATSAPP_NOT_CONNECTED" | "UPSTREAM_ERROR";
  error?: string;
}

export async function dispatchViaZoyaWhatsApp(payload: {
  eventKey: string;
  recipientPhone: string;
  messageBody: string;
}): Promise<DispatchWhatsAppResult> {
  if (!isValidRecipientPhone(payload.recipientPhone)) {
    return {
      ok: false,
      code: "INVALID_PHONE",
      error: `Invalid recipient phone number: '${payload.recipientPhone}'.`,
    };
  }

  const health = getWhatsAppHealth();
  if (!health.connected) {
    return {
      ok: false,
      code: "WHATSAPP_NOT_CONNECTED",
      error:
        "Delivery halted honestly: WhatsApp Business Platform is not connected in this environment (missing WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID). Attendance remains safely saved.",
    };
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
  const to = payload.recipientPhone.replace(/[^\d]/g, "");

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: payload.messageBody },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: `WhatsApp API responded with HTTP ${res.status}.`,
      };
    }

    return { ok: true, code: "OK" };
  } catch (err) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error: err instanceof Error ? err.message : "Network error reaching WhatsApp API.",
    };
  }
}
