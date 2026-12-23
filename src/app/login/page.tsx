import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ALL_ROLES, type UserRole } from "@/types/auth";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/badge";

const ROLE_ICONS: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  principal: ShieldCheck,
  teacher: BookOpen,
  office: Building2,
  accountant: Landmark,
  parent: Users,
  student: GraduationCap,
};

export default function LoginHubPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <Badge variant="neutral">Phase 1 · Application Foundation</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f2942]">
            Oakridge International School
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Select your role portal to sign in
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Each role uses a dedicated login experience, scoped dashboard, and permission-checked navigation workspace.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_ROLES.map((roleId) => {
            const role = ROLE_DEFINITIONS[roleId];
            const Icon = ROLE_ICONS[roleId];

            return (
              <Link
                key={role.id}
                href={role.loginPath}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-[#0f2942]/40 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#0f2942] transition-colors group-hover:bg-[#0f2942] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="neutral">{role.accessTier.split(" — ")[0]}</Badge>
                  </div>

                  <h2 className="mt-4 text-base font-semibold text-slate-900">
                    {role.label}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {role.portalSubtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-medium text-[#0f2942]">
                  <span>Open {role.shortLabel} Login</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-10 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs leading-relaxed text-slate-600">
          <strong className="text-slate-900">Phase 1 Scope Notice:</strong> Authentication, role-based access control, and user management are implemented as a modular frontend foundation using browser-local preview state. Backend database persistence, server-verified authentication, external integrations, automation workflows, and AI agent connections are intentionally deferred to later phases.
        </div>
      </main>
    </div>
  );
}
