import { NextRequest, NextResponse } from "next/server";
import { hasPermission } from "@/lib/rbac";
import { resolveServerUser } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  const auth = await resolveServerUser(req);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json(
      { error: auth.error ?? "Unauthorized" },
      { status: 401 }
    );
  }

  if (!hasPermission(auth.user, "ai_agents:view_centre")) {
    return NextResponse.json(
      { error: "Forbidden: execution monitoring is restricted to the Principal." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    persistence: "awaiting_database",
    note: "Persistent server-side execution logs require database integration in a later phase. Client preview logs are managed locally inside the Principal AI Agent Centre.",
    executions: [],
  });
}
