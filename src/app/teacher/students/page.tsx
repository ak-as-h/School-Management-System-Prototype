import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentDirectoryView } from "@/components/academic/student-directory-view";

export default function TeacherStudentsPage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["students:view_assigned"]}>
      <StudentDirectoryView mode="teacher" />
    </ProtectedRoute>
  );
}
