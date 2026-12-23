import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

export function generateStaticParams() {
  return ROLE_NAVIGATION.accountant
    .filter((item) => item.id !== "dashboard" && item.id !== "ai-agents")
    .map((item) => ({ module: item.id }));
}

export default async function AccountantModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("accountant", moduleSlug);
  if (!item || item.id === "dashboard" || item.id === "ai-agents") notFound();

  return (
    <ProtectedRoute
      allowedRoles={["accountant"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
