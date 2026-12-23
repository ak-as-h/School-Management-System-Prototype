"use client";

import React, { useState } from "react";
import { AlertTriangle, Cpu, Lock } from "lucide-react";
import { getAgentDisplayAccessLabel } from "@/config/ai-agents";
import { useAgents } from "@/context/agent-context";
import { useAuth } from "@/context/auth-context";
import { getAuthorizedAgents, isInternalRole } from "@/lib/rbac";
import type { SchoolAgentId } from "@/types/ai-integration";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentInteractionPanel } from "./agent-interaction-panel";

export function RoleAgentsWorkspace() {
  const { currentUser } = useAuth();
  const { agents } = useAgents();
  const [selectedId, setSelectedId] = useState<SchoolAgentId | null>(null);

  if (!currentUser || !isInternalRole(currentUser.role)) {
    return null;
  }

  const authorized = getAuthorizedAgents(currentUser, agents);
  const activeAgent =
    authorized.find((a) => a.id === selectedId) ?? authorized[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Scoped Access · Only Agents Authorized for Your Role Are Displayed
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Authorized AI Agents
        </h1>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          The existing custom AI agent framework is not yet connected in this workspace. Requests respect role authorization and human approval gates, and honestly report when the framework endpoint is unconfigured (no fake replies).
        </span>
      </div>

      {currentUser.role === "office" && !currentUser.hrAuthorized ? (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <Lock className="h-4 w-4 text-slate-500" />
          <span>
            <strong>Amy (HR Agent)</strong> is hidden because your Office Staff account is not flagged as HR-authorized by the Principal.
          </span>
        </div>
      ) : null}

      {authorized.length === 0 ? (
        <EmptyState
          icon={<Cpu className="h-6 w-6 text-slate-500" />}
          title="No AI agents authorized for your account"
          description="Contact the Principal if your role requires scoped access to any school assistant."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {authorized.map((agent) => {
              const selected = activeAgent?.id === agent.id;
              const accessLabel = getAgentDisplayAccessLabel(
                agent.roleAccess[currentUser.role as "teacher" | "office" | "accountant"].access
              );

              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedId(agent.id)}
                  className="w-full text-left cursor-pointer"
                >
                  <Card
                    className={
                      selected
                        ? "border-[#0f2942] ring-1 ring-[#0f2942]/20"
                        : "hover:border-[#0f2942]/35"
                    }
                  >
                    <CardBody className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                          <p className="text-[11px] text-slate-500">{agent.title}</p>
                        </div>
                        <Badge variant={agent.adminStatus === "active" ? "success" : "neutral"}>
                          {agent.adminStatus === "active" ? "Enabled" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600">
                        {agent.shortDescription}
                      </p>
                      <Badge variant="info">{accessLabel}</Badge>
                    </CardBody>
                  </Card>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {activeAgent ? <AgentInteractionPanel agent={activeAgent} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
