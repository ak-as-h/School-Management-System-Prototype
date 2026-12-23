import { ProtectedRoute } from "@/components/auth/protected-route";
import { AcademicReportsView } from "@/components/academic/academic-reports-view";

export default function PrincipalReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["principal"]} requiredPermissions={["reports:academic_view"]}>
      <AcademicReportsView mode="admin" />
    </ProtectedRoute>
  );
}
