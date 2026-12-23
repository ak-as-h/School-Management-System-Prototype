import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function StudentResultsPage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_results"]}>
      <StudentAcademicWrapper view="results" />
    </ProtectedRoute>
  );
}
