import { ProtectedRoute } from "@/components/auth/protected-route";
import { AttendanceHub } from "@/components/attendance/attendance-hub";

export default function PrincipalAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={["principal"]} requiredPermissions={["attendance:view_all"]}>
      <AttendanceHub mode="principal" />
    </ProtectedRoute>
  );
}
