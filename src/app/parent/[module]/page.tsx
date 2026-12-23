import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

const DEDICATED_PARENT = new Set(["dashboard", "children", "academic-progress", "homework", "examinations", "attendance"]);

export function generateStaticParams() {
  return ROLE_NAVIGATION.parent
    .filter((item) => !DEDICATED_PARENT.has(item.id))
    .map((item) => ({ module: item.id }));
}

export default async function ParentModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("parent", moduleSlug);
  if (!item || DEDICATED_PARENT.has(item.id)) notFound();

  return (
    <ProtectedRoute
      allowedRoles={["parent"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
