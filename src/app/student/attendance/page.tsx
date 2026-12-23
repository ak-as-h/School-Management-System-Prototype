import { ProtectedRoute } from "@/components/auth/protected-route";
import { AttendanceHub } from "@/components/attendance/attendance-hub";

export default function StudentAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={["student"]} requiredPermissions={["student:view_attendance"]}>
      <AttendanceHub mode="student" />
    </ProtectedRoute>
  );
}
