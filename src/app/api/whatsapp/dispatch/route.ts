import { NextRequest, NextResponse } from "next/server";
import { dispatchViaZoyaWhatsApp, getWhatsAppHealth } from "@/lib/whatsapp-adapter";
import { resolveServerUser } from "@/lib/server-auth";

// Process-scoped guard against concurrent duplicate dispatch of identical eventKey
const dispatchedEventKeys = new Set<string>();
const inFlightEventKeys = new Set<string>();

export async function GET(req: NextRequest) {
  const auth = await resolveServerUser(req);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: 401 });
  }
  if (
    auth.user.role !== "principal" &&
    auth.user.role !== "teacher" &&
    auth.user.role !== "office"
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({ health: getWhatsAppHealth() });
}

export async function POST(req: NextRequest) {
  const auth = await resolveServerUser(req);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json({ error: auth.error ?? "Unauthorized" }, { status: 401 });
  }

  // Only authorized internal staff (Principal, Teacher, Office) can trigger attendance notifications
  if (
    auth.user.role !== "principal" &&
    auth.user.role !== "teacher" &&
    auth.user.role !== "office"
  ) {
    return NextResponse.json(
      { error: "Forbidden: your role cannot dispatch attendance WhatsApp notifications." },
      { status: 403 }
    );
  }

  let body: { eventKey?: string; recipientPhone?: string; messageBody?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.eventKey || !body.recipientPhone || !body.messageBody) {
    return NextResponse.json(
      { error: "eventKey, recipientPhone, and messageBody are required." },
      { status: 400 }
    );
  }

  if (dispatchedEventKeys.has(body.eventKey)) {
    return NextResponse.json(
      { deliveryStatus: "sent", duplicatePrevented: true, agentId: "zoya" },
      { status: 200 }
    );
  }
  if (inFlightEventKeys.has(body.eventKey)) {
    return NextResponse.json(
      { error: "Concurrent dispatch already in progress for this eventKey.", code: "DUPLICATE_IN_FLIGHT" },
      { status: 409 }
    );
  }

  inFlightEventKeys.add(body.eventKey);
  try {
    const result = await dispatchViaZoyaWhatsApp({
      eventKey: body.eventKey,
      recipientPhone: body.recipientPhone,
      messageBody: body.messageBody,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          deliveryStatus: "failed",
          code: result.code,
          error: result.error,
        },
        {
          status:
            result.code === "INVALID_PHONE"
              ? 400
              : result.code === "WHATSAPP_NOT_CONNECTED"
              ? 503
              : 502,
        }
      );
    }

    dispatchedEventKeys.add(body.eventKey);
    return NextResponse.json({ deliveryStatus: "sent", agentId: "zoya" });
  } finally {
    inFlightEventKeys.delete(body.eventKey);
  }
}
