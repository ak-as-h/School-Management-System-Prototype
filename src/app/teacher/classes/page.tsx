import { ProtectedRoute } from "@/components/auth/protected-route";
import { TeacherClassesHub } from "@/components/academic/teacher-classes-hub";

export default function TeacherClassesPage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["academics:manage_assigned"]}>
      <TeacherClassesHub />
    </ProtectedRoute>
  );
}
