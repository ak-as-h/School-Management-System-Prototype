import { ProtectedRoute } from "@/components/auth/protected-route";
import { ParentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function ParentHomeworkPage() {
  return (
    <ProtectedRoute allowedRoles={["parent"]} requiredPermissions={["parent:view_child_homework"]}>
      <ParentAcademicWrapper view="homework" />
    </ProtectedRoute>
  );
}
