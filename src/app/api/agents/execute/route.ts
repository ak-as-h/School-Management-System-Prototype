import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SCHOOL_AGENTS } from "@/config/ai-agents";
import { invokeExistingAgent } from "@/lib/ai-framework-adapter";
import { canAccessAgent, isInternalRole } from "@/lib/rbac";
import { resolveServerUser } from "@/lib/server-auth";
import type { SchoolAgentId } from "@/types/ai-integration";

export async function POST(req: NextRequest) {
  const auth = await resolveServerUser(req);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json(
      { error: auth.error ?? "Unauthorized" },
      { status: 401 }
    );
  }

  if (!isInternalRole(auth.user.role)) {
    return NextResponse.json(
      { error: "Forbidden: external users cannot execute internal AI agents." },
      { status: 403 }
    );
  }

  let body: {
    agentId?: string;
    actionKey?: string;
    message?: string;
    adminStatusOverride?: string;
    approvalRequiredOverride?: boolean;
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const agentId = body.agentId as SchoolAgentId | undefined;
  const message = body.message?.trim() ?? "";
  const actionKey = body.actionKey?.trim() ?? "general_query";

  if (!agentId || !message) {
    return NextResponse.json(
      { error: "agentId and message are required." },
      { status: 400 }
    );
  }

  const agent = INITIAL_SCHOOL_AGENTS.find((a) => a.id === agentId);
  if (!agent) {
    return NextResponse.json(
      { error: `Unknown agent '${agentId}'. Only the 7 selected existing agents are registered.` },
      { status: 404 }
    );
  }

  // Enforce role + HR-authorization strictly on the server (ignoring any client role claims)
  if (!canAccessAgent(auth.user, agent)) {
    return NextResponse.json(
      {
        error: `Forbidden: role '${auth.user.role}' is not authorized to invoke ${agent.name}.`,
      },
      { status: 403 }
    );
  }

  // Note: Server uses authoritative agent status; preview override ignored for safety
  if (agent.adminStatus === "inactive") {
    return NextResponse.json(
      {
        code: "AGENT_INACTIVE",
        error: `${agent.name} is currently deactivated by the Principal. New executions are blocked while historical records remain preserved.`,
      },
      { status: 403 }
    );
  }

  // Enforce human approval policies BEFORE invoking the framework
  const matchedPolicy = agent.approvalPolicies.find((p) => p.actionKey === actionKey);
  if (matchedPolicy?.requiresApproval) {
    return NextResponse.json(
      {
        status: "awaiting_approval",
        approvalStatus: "pending",
        agentId: agent.id,
        actionKey,
        message: `Action '${matchedPolicy.label}' requires authorized Principal approval before execution.`,
      },
      { status: 202 }
    );
  }

  const result = await invokeExistingAgent({
    agentId: agent.id,
    actionKey,
    message,
    actorUserId: auth.user.id,
    actorRole: auth.user.role,
    allowedModules: agent.moduleBindings.map((m) => m.moduleName),
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        status: "failed",
        code: result.code,
        error: result.error,
      },
      { status: result.code === "FRAMEWORK_NOT_CONNECTED" ? 503 : 502 }
    );
  }

  return NextResponse.json({
    status: "completed",
    resultSummary: result.resultSummary,
  });
}
