import { ProtectedRoute } from "@/components/auth/protected-route";
import { AttendanceHub } from "@/components/attendance/attendance-hub";

export default function ParentAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={["parent"]} requiredPermissions={["parent:view_child_attendance"]}>
      <AttendanceHub mode="parent" />
    </ProtectedRoute>
  );
}
