import { ProtectedRoute } from "@/components/auth/protected-route";
import { ParentAcademicWrapper } from "@/components/academic/scoped-academic-wrappers";

export default function ParentChildrenPage() {
  return (
    <ProtectedRoute allowedRoles={["parent"]} requiredPermissions={["parent:view_linked_children"]}>
      <ParentAcademicWrapper view="children" />
    </ProtectedRoute>
  );
}
