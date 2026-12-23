import { ProtectedRoute } from "@/components/auth/protected-route";
import { RoleAgentsWorkspace } from "@/components/agents/role-agents-workspace";

export default function TeacherAiAgentsPage() {
  return (
    <ProtectedRoute
      allowedRoles={["teacher"]}
      requiredPermissions={["ai_agents:access_assigned"]}
    >
      <RoleAgentsWorkspace />
    </ProtectedRoute>
  );
}
