import { ProtectedRoute } from "@/components/auth/protected-route";
import { AcademicsHub } from "@/components/academic/academics-hub";

export default function PrincipalAcademicsPage() {
  return (
    <ProtectedRoute allowedRoles={["principal"]} requiredPermissions={["academics:view_all"]}>
      <AcademicsHub />
    </ProtectedRoute>
  );
}
