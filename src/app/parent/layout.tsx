import { RoleLayoutShell } from "@/components/layout/role-layout-shell";

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayoutShell role="parent">{children}</RoleLayoutShell>;
}
