import { RoleLayoutShell } from "@/components/layout/role-layout-shell";

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayoutShell role="office">{children}</RoleLayoutShell>;
}
