import { notFound } from "next/navigation";
import { findNavItemByModule, ROLE_NAVIGATION } from "@/config/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ModulePlaceholder } from "@/components/modules/module-placeholder";

const DEDICATED_STUDENT = new Set(["dashboard", "profile", "timetable", "homework", "examinations", "results", "attendance"]);

export function generateStaticParams() {
  return ROLE_NAVIGATION.student
    .filter((item) => !DEDICATED_STUDENT.has(item.id))
    .map((item) => ({ module: item.id }));
}

export default async function StudentModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: moduleSlug } = await params;
  const item = findNavItemByModule("student", moduleSlug);
  if (!item || DEDICATED_STUDENT.has(item.id)) notFound();

  return (
    <ProtectedRoute
      allowedRoles={["student"]}
      requiredPermissions={item.requiredPermissions ?? []}
    >
      <ModulePlaceholder item={item} />
    </ProtectedRoute>
  );
}
