import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function StudentProfilePage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_self_profile"]}>
      <StudentAcademicWrapper view="profile" />
    </ProtectedRoute>
  );
}
