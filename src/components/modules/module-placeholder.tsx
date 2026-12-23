"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers, Lock, ShieldCheck } from "lucide-react";
import { PERMISSION_LABELS } from "@/config/permissions";
import { ROLE_DEFINITIONS } from "@/config/roles";
import type { NavItemConfig } from "@/config/navigation";
import { useAuth } from "@/context/auth-context";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

export function ModulePlaceholder({
  item,
}: {
  item: NavItemConfig;
}) {
  const { currentUser } = useAuth();
  if (!currentUser) return null;
  const roleDef = ROLE_DEFINITIONS[currentUser.role];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {item.label}
            </h1>
            <Badge variant={item.isFutureModule ? "info" : "neutral"}>
              {item.isFutureModule ? "Reserved for Future Phase" : "Temporary Interface State"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">{item.description}</p>
        </div>
        <Link href={roleDef.dashboardPath}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Button>
        </Link>
      </div>

      <EmptyState
        icon={<Layers className="h-6 w-6 text-[#0f2942]" />}
        badge={
          <Badge variant="neutral">
            {item.isFutureModule ? "No external service or agent connected" : "Awaiting Phase 2 data layer"}
          </Badge>
        }
        title={
          item.isFutureModule
            ? `${item.label} integration boundary prepared`
            : `${item.label} module is ready for data binding`
        }
        description={
          item.id === "ai-agent-centre"
            ? "This workspace is reserved exclusively for integrating your existing custom AI agent framework in a future phase. No AI agents, prompts, or simulated executions are active in Phase 1."
            : item.id === "automation-centre"
            ? "This workspace is reserved for approval-gated school workflow automations in a future phase. No automation runners or background triggers are configured in Phase 1."
            : "The route, role guard, navigation structure, and UI shell are established. Database records, CRUD actions, and backend API operations are deferred to subsequent phases."
        }
      />

      <Card>
        <CardHeader
          title="Module Access & Readiness"
          subtitle="Current route protection policy applied to this module"
        />
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-4 w-4 text-[#0f2942]" />
                Authorized Role
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {roleDef.label}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Lock className="h-4 w-4 text-[#0f2942]" />
                Route Guard
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                Protected · Role & Permission Checked
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-600">Required Permissions</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(item.requiredPermissions ?? []).length > 0 ? (
                  (item.requiredPermissions ?? []).map((perm) => (
                    <Badge key={perm} variant="neutral">
                      {PERMISSION_LABELS[perm]}
                    </Badge>
                  ))
                ) : (
                  <Badge variant="neutral">Authenticated Workspace</Badge>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
