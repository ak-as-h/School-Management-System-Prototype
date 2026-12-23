"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  History,
  RotateCcw,
  ScrollText,
  XCircle,
} from "lucide-react";
import { getAgentDisplayAccessLabel } from "@/config/ai-agents";
import { useAgents } from "@/context/agent-context";
import { cn, formatShortDate } from "@/lib/utils";
import type {
  AgentExecutionStatus,
  InternalRole,
  SchoolAgentConfig,
  SchoolAgentId,
} from "@/types/ai-integration";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentDetailView } from "./agent-detail-view";

export function PrincipalAgentCentre() {
  const { agents, executions, auditLogs, reviewApproval, resetAgentRegistry } = useAgents();
  const [view, setView] = useState<"agents" | "executions" | "audit">("agents");
  const [selectedAgentId, setSelectedAgentId] = useState<SchoolAgentId | null>(null);
  const [selectedTab, setSelectedTab] = useState<"overview" | "interact">("overview");

  // Monitoring filters
  const [filterAgent, setFilterAgent] = useState<"all" | SchoolAgentId>("all");
  const [filterRole, setFilterRole] = useState<"all" | InternalRole>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | AgentExecutionStatus>("all");
  const [filterDate, setFilterDate] = useState("");

  const activeAgent: SchoolAgentConfig | null = selectedAgentId
    ? agents.find((a) => a.id === selectedAgentId) ?? null
    : null;

  const stats = useMemo(() => {
    return {
      total: agents.length,
      active: agents.filter((a) => a.adminStatus === "active").length,
      inactive: agents.filter((a) => a.adminStatus === "inactive").length,
      needsAttention: agents.filter((a) => a.connectionStatus !== "connected").length,
      recentExecs: executions.length,
      failed: executions.filter((e) => e.status === "failed").length,
      pendingApprovals: executions.filter((e) => e.status === "awaiting_approval").length,
    };
  }, [agents, executions]);

  const filteredExecutions = useMemo(() => {
    return executions.filter((e) => {
      if (filterAgent !== "all" && e.agentId !== filterAgent) return false;
      if (filterRole !== "all" && e.executedByRole !== filterRole) return false;
      if (filterStatus !== "all" && e.status !== filterStatus) return false;
      if (filterDate && !e.startedAt.startsWith(filterDate)) return false;
      return true;
    });
  }, [executions, filterAgent, filterRole, filterStatus, filterDate]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Principal Governance · 7 Selected Existing Agents Only
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            AI Agent Management Centre
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={resetAgentRegistry}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Preview Logs
        </Button>
      </div>

      {/* Honest Framework Dependency Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div className="leading-relaxed">
          <p className="font-semibold">
            External Custom AI Agent Framework Not Connected in This Workspace
          </p>
          <p className="mt-0.5">
            All seven selected agents (<strong>Zoya, Ancy, Nila, Mark, Meera, Tara, Amy</strong>) are registered with RBAC policies, human approval gates, execution monitoring, audit logs, and guarded backend API routes. Live runtime calls and existing framework tool manifests require attaching the external framework repository and setting <code className="rounded bg-amber-100 px-1 py-0.5 text-[11px]">AI_FRAMEWORK_BASE_URL</code>. No simulated AI responses or invented tools are used.
          </p>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard label="Integrated Agents" value={stats.total} meta="Selected registry" />
        <StatCard label="Active (Policy)" value={stats.active} meta="Enabled by Principal" tone="success" />
        <StatCard label="Inactive" value={stats.inactive} meta="New runs blocked" />
        <StatCard
          label="Needs Attention"
          value={stats.needsAttention}
          meta="Awaiting framework"
          tone="warning"
        />
        <StatCard label="Executions" value={stats.recentExecs} meta="Recorded locally" />
        <StatCard label="Failed" value={stats.failed} meta="Errors logged" tone="danger" />
        <StatCard
          label="Pending Approvals"
          value={stats.pendingApprovals}
          meta="Human review"
          tone={stats.pendingApprovals > 0 ? "warning" : "default"}
        />
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setView("agents")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
            view === "agents"
              ? "bg-[#0f2942] text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <Cpu className="h-3.5 w-3.5" />
          Agents ({agents.length})
        </button>
        <button
          type="button"
          onClick={() => setView("executions")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
            view === "executions"
              ? "bg-[#0f2942] text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <History className="h-3.5 w-3.5" />
          Execution Monitoring ({executions.length})
        </button>
        <button
          type="button"
          onClick={() => setView("audit")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
            view === "audit"
              ? "bg-[#0f2942] text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <ScrollText className="h-3.5 w-3.5" />
          Audit Log ({auditLogs.length})
        </button>
      </div>

      {/* Agents Grid */}
      {view === "agents" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => {
            const authorizedRoles = (
              ["principal", "teacher", "office", "accountant"] as InternalRole[]
            ).filter((r) => agent.roleAccess[r].access !== "none");

            return (
              <Card key={agent.id} className="flex flex-col justify-between">
                <CardBody className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">{agent.name}</h2>
                      <p className="text-xs font-medium text-slate-500">{agent.title}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={agent.adminStatus === "active" ? "success" : "neutral"}>
                        {agent.adminStatus === "active" ? "Enabled" : "Inactive"}
                      </Badge>
                      <Badge variant="warning">Unconnected</Badge>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {agent.shortDescription}
                  </p>

                  <div className="space-y-2 border-t border-slate-100 pt-3 text-[11px]">
                    <div>
                      <span className="font-medium text-slate-500">Authorized Roles:</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {authorizedRoles.map((r) => (
                          <Badge key={r} variant="neutral">
                            {r} ({getAgentDisplayAccessLabel(agent.roleAccess[r].access)})
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>
                        Tools:{" "}
                        <strong className="text-slate-800">
                          {agent.connectedTools.length} connected
                        </strong>{" "}
                        ({agent.moduleBindings.length} module slots)
                      </span>
                      <span>
                        Last run:{" "}
                        <strong className="text-slate-800">
                          {agent.lastExecutionAt ? formatShortDate(agent.lastExecutionAt) : "Never"}
                        </strong>
                      </span>
                    </div>
                  </div>
                </CardBody>

                <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setSelectedTab("overview");
                      setSelectedAgentId(agent.id);
                    }}
                  >
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedTab("interact");
                      setSelectedAgentId(agent.id);
                    }}
                  >
                    Test
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* Execution Monitoring */}
      {view === "executions" ? (
        <Card>
          <CardHeader
            title="Execution Monitoring & Approvals"
            subtitle="Filter by agent, user role, status, and date"
          />
          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
            <select
              aria-label="Filter by agent"
              value={filterAgent}
              onChange={(e) => setFilterAgent(e.target.value as "all" | SchoolAgentId)}
              className="h-8.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Agents</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by role"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as "all" | InternalRole)}
              className="h-8.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Roles</option>
              <option value="principal">Principal</option>
              <option value="teacher">Teacher</option>
              <option value="office">Office Staff</option>
              <option value="accountant">Accountant</option>
            </select>

            <select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "all" | AgentExecutionStatus)}
              className="h-8.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="awaiting_approval">Awaiting Approval</option>
              <option value="rejected">Rejected</option>
            </select>

            <input
              type="date"
              aria-label="Filter by date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="h-8.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Agent / Purpose</th>
                  <th className="px-5 py-3">Executing User</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Approval</th>
                  <th className="px-5 py-3">Timestamps</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExecutions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                      No execution records match the current filters. Open an agent&apos;s Test Interface to exercise approval queuing and guarded endpoint responses.
                    </td>
                  </tr>
                ) : (
                  filteredExecutions.map((ex) => (
                    <tr key={ex.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 text-xs">
                        <p className="font-semibold text-slate-900">{ex.agentName}</p>
                        <p className="text-[11px] text-slate-600">{ex.purpose}</p>
                        {ex.errorDetails ? (
                          <p className="mt-1 text-[11px] text-rose-700">{ex.errorDetails}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        <p className="font-medium">{ex.executedByName}</p>
                        <p className="text-[11px] capitalize text-slate-500">{ex.executedByRole}</p>
                      </td>
                      <td className="px-5 py-3.5">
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
                      </td>
                      <td className="px-5 py-3.5 text-xs capitalize text-slate-600">
                        {ex.approvalStatus.replace("_", " ")}
                      </td>
                      <td className="px-5 py-3.5 text-[11px] text-slate-500">
                        <p>Start: {formatShortDate(ex.startedAt)}</p>
                        <p>End: {ex.completedAt ? formatShortDate(ex.completedAt) : "—"}</p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {ex.status === "awaiting_approval" ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => reviewApproval(ex.id, "approved")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => reviewApproval(ex.id, "rejected")}
                            >
                              <XCircle className="h-3.5 w-3.5 text-rose-600" />
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* Audit Log */}
      {view === "audit" ? (
        <Card>
          <CardHeader
            title="Agent Configuration & Security Audit Log"
            subtitle="Records status toggles, permission changes, approval updates, and reviews"
          />
          {auditLogs.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              No configuration changes logged yet. Toggle an agent status or permission to record an audit entry.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-start justify-between gap-2 px-5 py-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">{log.agentId}</Badge>
                      <span className="font-semibold text-slate-900">{log.action}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{log.details}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Actor: {log.actorName} ({log.actorRole})
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {formatShortDate(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {activeAgent ? (
        <AgentDetailView
          agent={activeAgent}
          initialTab={selectedTab}
          onClose={() => setSelectedAgentId(null)}
        />
      ) : null}
    </div>
  );
}
