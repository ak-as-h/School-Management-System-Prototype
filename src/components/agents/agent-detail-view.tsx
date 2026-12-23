"use client";

import React, { useState } from "react";
import {
  Activity,
  CheckCircle2,
  Lock,
  Plug,
  Settings,
  Shield,
  Terminal,
  X,
} from "lucide-react";
import { getAgentDisplayAccessLabel } from "@/config/ai-agents";
import { useAgents } from "@/context/agent-context";
import { formatShortDate } from "@/lib/utils";
import type {
  AgentAccessLevel,
  InternalRole,
  SchoolAgentConfig,
} from "@/types/ai-integration";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentInteractionPanel } from "./agent-interaction-panel";

type DetailTab =
  | "overview"
  | "capabilities"
  | "tools"
  | "permissions"
  | "history"
  | "configuration"
  | "performance"
  | "interact";

const NON_PRINCIPAL_ROLES: Exclude<InternalRole, "principal">[] = [
  "teacher",
  "office",
  "accountant",
];

const ACCESS_OPTIONS: { value: AgentAccessLevel; label: string }[] = [
  { value: "none", label: "No Access" },
  { value: "limited", label: "Limited" },
  { value: "finance_communication", label: "Finance Communication" },
  { value: "hr_authorized_only", label: "HR-Authorized Only" },
];

export function AgentDetailView({
  agent,
  onClose,
  initialTab = "overview",
}: {
  agent: SchoolAgentConfig;
  onClose: () => void;
  initialTab?: DetailTab;
}) {
  const {
    executions,
    setAgentAdminStatus,
    updateRoleAccess,
    toggleApprovalPolicy,
    updateMaxExecutions,
  } = useAgents();
  const [tab, setTab] = useState<DetailTab>(initialTab);
  const [limitDraft, setLimitDraft] = useState(String(agent.maxExecutionsPerHour));

  const agentExecutions = executions.filter((e) => e.agentId === agent.id);
  const failedCount = agentExecutions.filter((e) => e.status === "failed").length;
  const completedCount = agentExecutions.filter((e) => e.status === "completed").length;
  const pendingApprovalCount = agentExecutions.filter(
    (e) => e.status === "awaiting_approval"
  ).length;

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "capabilities", label: "Capabilities" },
    { id: "tools", label: "Connected Tools" },
    { id: "permissions", label: "Permissions" },
    { id: "history", label: "Execution History" },
    { id: "configuration", label: "Configuration" },
    { id: "performance", label: "Performance" },
    { id: "interact", label: "Test Interface" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{agent.name}</h2>
              <Badge variant={agent.adminStatus === "active" ? "success" : "danger"}>
                {agent.adminStatus === "active" ? "Active (Policy)" : "Inactive"}
              </Badge>
              <Badge variant="warning">Awaiting Framework</Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{agent.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agent details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab strip */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer " +
                (tab === t.id
                  ? "bg-[#0f2942] text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900")
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "overview" ? (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-slate-700">{agent.shortDescription}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <p className="text-slate-500">Admin Status</p>
                  <p className="mt-1 font-semibold capitalize text-slate-900">
                    {agent.adminStatus}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <p className="text-slate-500">Connected Tools</p>
                  <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                    {agent.connectedTools.length} attached ({agent.moduleBindings.length} slots)
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <p className="text-slate-500">Last Execution</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {agent.lastExecutionAt ? formatShortDate(agent.lastExecutionAt) : "Never"}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <strong>Framework Integration Dependency:</strong> The existing custom AI agent framework repository and API credentials are not present in this workspace. Sensitive credentials, API keys, and system prompts are never stored or exposed in the UI.
              </div>
            </div>
          ) : null}

          {tab === "capabilities" ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                School-Adapted Responsibilities
              </h3>
              <ul className="space-y-2">
                {agent.schoolResponsibilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {tab === "tools" ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <Plug className="h-4 w-4 shrink-0 text-[#0f2942]" />
                <span>
                  Zero framework tools are invented here. Once the existing custom agent framework is connected, discovered tools will map to these school module boundaries.
                </span>
              </div>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {agent.moduleBindings.map((m) => (
                  <div
                    key={m.moduleName}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{m.moduleName}</p>
                      <p className="text-[11px] text-slate-500">{m.scopeNote}</p>
                    </div>
                    <Badge variant={m.frameworkToolMapped ? "success" : "warning"}>
                      {m.frameworkToolMapped ? m.mappedToolId : "Awaiting tool mapping"}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {tab === "permissions" ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Shield className="h-4 w-4 text-[#0f2942]" />
                <span>
                  Only the Principal can modify role-level agent permissions. Parents and Students always remain strictly blocked.
                </span>
              </div>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">Principal / Super Admin</p>
                    <p className="text-[11px] text-slate-500">Full governance (locked)</p>
                  </div>
                  <Badge variant="navy">Full Access</Badge>
                </div>
                {NON_PRINCIPAL_ROLES.map((r) => {
                  const policy = agent.roleAccess[r];
                  return (
                    <div
                      key={r}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold capitalize text-slate-900">{r}</p>
                        <p className="text-[11px] text-slate-500">{policy.scopeDescription}</p>
                      </div>
                      <select
                        aria-label={`${r} access level`}
                        value={policy.access}
                        onChange={(e) =>
                          updateRoleAccess(agent.id, r, e.target.value as AgentAccessLevel)
                        }
                        className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs focus:border-[#0f2942] focus:outline-none"
                      >
                        {ACCESS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between bg-rose-50/50 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-rose-700" />
                    <span className="font-medium text-rose-900">Parents & Students</span>
                  </div>
                  <Badge variant="danger">Strictly Denied</Badge>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Current display summary: Teacher ({getAgentDisplayAccessLabel(agent.roleAccess.teacher.access)}), Office ({getAgentDisplayAccessLabel(agent.roleAccess.office.access)}), Accountant ({getAgentDisplayAccessLabel(agent.roleAccess.accountant.access)}).
              </p>
            </div>
          ) : null}

          {tab === "history" ? (
            <div className="space-y-3">
              {agentExecutions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-xs text-slate-500">
                  No execution history recorded for {agent.name} yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {agentExecutions.map((ex) => (
                    <div key={ex.id} className="px-4 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{ex.purpose}</span>
                        <Badge
                          variant={
                            ex.status === "completed"
                              ? "success"
                              : ex.status === "awaiting_approval"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {ex.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        By {ex.executedByName} ({ex.executedByRole}) · {formatShortDate(ex.startedAt)}
                      </p>
                      {ex.errorDetails ? (
                        <p className="mt-1 text-[11px] text-rose-700">{ex.errorDetails}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {tab === "configuration" ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Agent Operational Status</p>
                  <p className="text-xs text-slate-500">
                    Deactivating blocks all new executions while preserving execution history.
                  </p>
                </div>
                <Button
                  variant={agent.adminStatus === "active" ? "danger" : "primary"}
                  size="sm"
                  onClick={() =>
                    setAgentAdminStatus(
                      agent.id,
                      agent.adminStatus === "active" ? "inactive" : "active"
                    )
                  }
                >
                  {agent.adminStatus === "active" ? "Deactivate" : "Activate"}
                </Button>
              </div>

              <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Settings className="h-4 w-4 text-[#0f2942]" />
                  Human Approval Requirements
                </div>
                <div className="space-y-2">
                  {agent.approvalPolicies.map((p) => (
                    <label
                      key={p.actionKey}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={p.requiresApproval}
                        onChange={(e) =>
                          toggleApprovalPolicy(agent.id, p.actionKey, e.target.checked)
                        }
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        <strong className="text-slate-900">{p.label}</strong>
                        <span className="mt-0.5 block text-[11px] text-slate-500">
                          {p.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 p-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-900">
                    Hourly Execution Limit
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Enforced once the live framework connector is active.
                  </p>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={limitDraft}
                    onChange={(e) => setLimitDraft(e.target.value)}
                    className="mt-2 h-9 w-32 rounded-lg border border-slate-300 px-3 text-xs tabular-nums focus:border-[#0f2942] focus:outline-none"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => updateMaxExecutions(agent.id, Number(limitDraft) || 10)}
                >
                  Save Limit
                </Button>
              </div>
            </div>
          ) : null}

          {tab === "performance" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Completed</p>
                  <p className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
                    {completedCount}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Failed</p>
                  <p className="mt-1 text-xl font-semibold text-rose-700 tabular-nums">
                    {failedCount}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">Awaiting Approval</p>
                  <p className="mt-1 text-xl font-semibold text-amber-700 tabular-nums">
                    {pendingApprovalCount}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                <Activity className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 font-medium text-slate-700">
                  No synthetic performance metrics displayed
                </p>
                <p className="mt-1">
                  Latency, success rate, and tool accuracy will populate automatically once the live custom AI agent framework executes real tasks.
                </p>
              </div>
            </div>
          ) : null}

          {tab === "interact" ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Terminal className="h-4 w-4 text-[#0f2942]" />
                <span>Guarded execution test via <code className="rounded bg-slate-100 px-1 py-0.5">/api/agents/execute</code></span>
              </div>
              <AgentInteractionPanel agent={agent} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
