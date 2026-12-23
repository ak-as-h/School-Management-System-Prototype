import { ProtectedRoute } from "@/components/auth/protected-route";
import { RoleAgentsWorkspace } from "@/components/agents/role-agents-workspace";

export default function AccountantAiAgentsPage() {
  return (
    <ProtectedRoute
      allowedRoles={["accountant"]}
      requiredPermissions={["ai_agents:access_assigned"]}
    >
      <RoleAgentsWorkspace />
    </ProtectedRoute>
  );
}
