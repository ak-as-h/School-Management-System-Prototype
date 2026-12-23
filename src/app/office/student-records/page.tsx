import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentDirectoryView } from "@/components/academic/student-directory-view";

export default function OfficeStudentRecordsPage() {
  return (
    <ProtectedRoute allowedRoles={["office"]} requiredPermissions={["students:manage_registration"]}>
      <StudentDirectoryView mode="admin" />
    </ProtectedRoute>
  );
}
