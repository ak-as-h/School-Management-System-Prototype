import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function StudentHomeworkPage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_homework"]}>
      <StudentAcademicWrapper view="homework" />
    </ProtectedRoute>
  );
}
