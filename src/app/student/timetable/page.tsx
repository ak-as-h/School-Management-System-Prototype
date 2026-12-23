import { ProtectedRoute } from "@/components/auth/protected-route";
import { StudentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function StudentTimetablePage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_timetable"]}>
      <StudentAcademicWrapper view="timetable" />
    </ProtectedRoute>
  );
}
