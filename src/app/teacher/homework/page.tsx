import { ProtectedRoute } from "@/components/auth/protected-route";
import { HomeworkView } from "@/components/academic/homework-view";

export default function TeacherHomeworkPage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["homework:manage_assigned"]}>
      <HomeworkView mode="teacher" />
    </ProtectedRoute>
  );
}
