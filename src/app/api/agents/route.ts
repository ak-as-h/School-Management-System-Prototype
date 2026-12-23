import { NextRequest, NextResponse } from "next/server";
import { INITIAL_SCHOOL_AGENTS } from "@/config/ai-agents";
import { getFrameworkHealth } from "@/lib/ai-framework-adapter";
import { getAuthorizedAgents, isInternalRole } from "@/lib/rbac";
import { resolveServerUser } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  const auth = await resolveServerUser(req);
  if (!auth.authenticated || !auth.user) {
    return NextResponse.json(
      { error: auth.error ?? "Unauthorized" },
      { status: 401 }
    );
  }

  // Parents & Students strictly have NO access to agent management APIs.
  if (!isInternalRole(auth.user.role)) {
    return NextResponse.json(
      {
        error: "Forbidden: Parents and students cannot access internal AI agent APIs.",
      },
      { status: 403 }
    );
  }

  const authorized = getAuthorizedAgents(auth.user, INITIAL_SCHOOL_AGENTS).map(
    (agent) => ({
      id: agent.id,
      name: agent.name,
      title: agent.title,
      shortDescription: agent.shortDescription,
      adminStatus: agent.adminStatus,
      connectionStatus: agent.connectionStatus,
      connectedToolsCount: agent.connectedTools.length,
      roleScope: agent.roleAccess[auth.user!.role as keyof typeof agent.roleAccess],
      moduleBindings: agent.moduleBindings.map((m) => m.moduleName),
      approvalPolicies: agent.approvalPolicies,
    })
  );

  return NextResponse.json({
    framework: getFrameworkHealth(),
    agents: authorized,
  });
}
