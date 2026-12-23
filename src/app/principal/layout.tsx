import { RoleLayoutShell } from "@/components/layout/role-layout-shell";

export default function PrincipalLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayoutShell role="principal">{children}</RoleLayoutShell>;
}
