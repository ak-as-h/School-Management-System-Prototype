import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

const DEDICATED_OFFICE = new Set(["dashboard", "ai-agents", "student-records", "admissions", "front-desk", "visitors"]);

export function generateStaticParams() {
  return ROLE_NAVIGATION.office
    .filter((item) => !DEDICATED_OFFICE.has(item.id))
    .map((item) => ({ module: item.id }));
}

export default async function OfficeModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("office", moduleSlug);
  if (!item || DEDICATED_OFFICE.has(item.id)) notFound();

  return (
    <ProtectedRoute
      allowedRoles={["office"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
