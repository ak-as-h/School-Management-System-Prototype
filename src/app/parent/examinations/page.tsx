import { ProtectedRoute } from "@/components/auth/protected-route";
import { ParentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function ParentExaminationsPage() {
  return (
    <ProtectedRoute allowedRoles={["parent"]} requiredPermissions={["parent:view_child_exams"]}>
      <ParentAcademicWrapper view="examinations" />
    </ProtectedRoute>
  );
}
