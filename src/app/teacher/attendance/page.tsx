import { ProtectedRoute } from "@/components/auth/protected-route";
import { AttendanceHub } from "@/components/attendance/attendance-hub";

export default function TeacherAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={["teacher"]} requiredPermissions={["attendance:manage_assigned"]}>
      <AttendanceHub mode="teacher" />
    </ProtectedRoute>
  );
}
