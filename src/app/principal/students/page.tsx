import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentDirectoryView } from "@/components/academic/student-directory-view";

export default function PrincipalStudentsPage() {
  return (
    <ProtectedRoute allowedRoles={["principal"]} requiredPermissions={["students:view_all"]}>
      <StudentDirectoryView mode="admin" />
    </ProtectedRoute>
  );
}
