import { ProtectedRoute } from "@/components/auth/protected-route";
import { ParentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function ParentAcademicProgressPage() {
  return (
    <ProtectedRoute allowedRoles={["parent"]} requiredPermissions={["parent:view_child_academics"]}>
      <ParentAcademicWrapper view="progress" />
    </ProtectedRoute>
  );
}
