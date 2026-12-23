import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function StudentExaminationsPage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_exams"]}>
      <StudentAcademicWrapper view="examinations" />
    </ProtectedRoute>
  );
}
