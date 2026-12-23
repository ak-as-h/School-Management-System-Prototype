import { ProtectedRoute } from "@/components/auth/protected-route";
import { FrontDeskView } from "@/components/admissions/front-desk-view";

export default function OfficeVisitorsPage() {
  return (
    <ProtectedRoute allowedRoles={["office"]} requiredPermissions={["visitors:manage"]}>
      <FrontDeskView initialTab="visitors" />
    </ProtectedRoute>
  );
}
