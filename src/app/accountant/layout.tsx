import { RoleLayoutShell } from "@/components/layout/role-layout-shell";

export default function AccountantLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayoutShell role="accountant">{children}</RoleLayoutShell>;
}
