import { ProtectedRoute } from "@/components/auth/protected-route";
import { AcademicReportsView } from "@/components/academic/academic-reports-view";

export default function TeacherReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["reports:academic_view"]}>
      <AcademicReportsView mode="teacher" />
    </ProtectedRoute>
  );
}
