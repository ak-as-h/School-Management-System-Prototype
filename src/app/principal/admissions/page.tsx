import { ProtectedRoute } from "@/components/auth/protected-route";
import { AdmissionsHub } from "@/components/admissions/admissions-hub";

export default function PrincipalAdmissionsPage() {
  return (
    <ProtectedRoute allowedRoles={["principal"]} requiredPermissions={["admissions:manage"]}>
      <AdmissionsHub />
    </ProtectedRoute>
  );
}
