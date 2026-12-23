import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

const DEDICATED_TEACHER = new Set(["dashboard", "ai-agents", "classes", "students", "homework", "examinations", "reports", "attendance"]);

export function generateStaticParams() {
  return ROLE_NAVIGATION.teacher
    .filter((item) => !DEDICATED_TEACHER.has(item.id))
    .map((item) => ({ module: item.id }));
}

export default async function TeacherModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("teacher", moduleSlug);
  if (!item || DEDICATED_TEACHER.has(item.id)) notFound();

  return (
    <ProtectedRoute
      allowedRoles={["teacher"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
