import { notFound } from "next/navigation";
import { isValidRole } from "@/config/roles";
import { ALL_ROLES } from "@/types/auth";
import { RoleLoginView } from "@/components/auth/role-login-view";

export function generateStaticParams() {
  return ALL_ROLES.map((role) => ({ role }));
}

export default async function RoleLoginPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!isValidRole(role)) {
    notFound();
  }
  return <RoleLoginView role={role} />;
}
