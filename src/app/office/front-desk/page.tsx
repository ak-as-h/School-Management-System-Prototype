import { ProtectedRoute } from "@/components/auth/protected-route";
import { FrontDeskView } from "@/components/admissions/front-desk-view";

export default function OfficeFrontDeskPage() {
  return (
    <ProtectedRoute allowedRoles={["office"]} requiredPermissions={["front_desk:manage"]}>
      <FrontDeskView initialTab="dashboard" />
    </ProtectedRoute>
  );
}
