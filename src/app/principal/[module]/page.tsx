import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

const DEDICATED_PRINCIPAL = new Set(["dashboard", "users", "ai-agent-centre", "students", "academics", "reports", "attendance", "admissions"]);

export function generateStaticParams() {
  return ROLE_NAVIGATION.principal
    .filter((item) => !DEDICATED_PRINCIPAL.has(item.id))
    .map((item) => ({ module: item.id }));
}

export default async function PrincipalModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("principal", moduleSlug);
  if (!item || DEDICATED_PRINCIPAL.has(item.id)) {
    notFound();
  }

  return (
    <ProtectedRoute
      allowedRoles={["principal"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
