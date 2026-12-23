import { ProtectedRoute } from "@/components/auth/protected-route";
import { ExaminationsView } from "@/components/academic/examinations-view";

export default function TeacherExaminationsPage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["exams:manage_assigned"]}>
      <ExaminationsView mode="teacher" initialTab="marks" />
    </ProtectedRoute>
  );
}
