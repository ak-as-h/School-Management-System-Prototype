import { ProtectedRoute } from "@/components/auth/protected-route";
import { UserManagementView } from "@/components/users/user-management-view";

export default function PrincipalUsersPage() {
  return (
    <ProtectedRoute
      allowedRoles={["principal"]}
      requiredPermissions={["users:view", "users:manage"]}
    >
      <UserManagementView />
    </ProtectedRoute>
  );
}
