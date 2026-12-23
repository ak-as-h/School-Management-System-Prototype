import { ProtectedRoute } from "@/components/auth/protected-route";
import { PrincipalAgentCentre } from "@/components/agents/principal-agent-centre";

export default function PrincipalAiAgentCentrePage() {
  return (
    <ProtectedRoute
      allowedRoles={["principal"]}
      requiredPermissions={["ai_agents:view_centre"]}
    >
      <PrincipalAgentCentre />
    </ProtectedRoute>
  );
}
