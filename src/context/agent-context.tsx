"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_SCHOOL_AGENTS } from "@/config/ai-agents";
import { useAuth } from "@/context/auth-context";
import { canAccessAgent, hasPermission, isInternalRole } from "@/lib/rbac";
import { readStorage, writeStorage } from "@/lib/storage";
import type {
  AgentAccessLevel,
  AgentAdminStatus,
  AgentAuditLogEntry,
  AgentExecutionRecord,
  InternalRole,
  SchoolAgentConfig,
  SchoolAgentId,
} from "@/types/ai-integration";

const AGENT_STORAGE_KEYS = {
  AGENTS: "oakridge_sms_v1_agents",
  EXECUTIONS: "oakridge_sms_v1_agent_executions",
  AUDIT_LOGS: "oakridge_sms_v1_agent_audit_logs",
} as const;

interface AgentContextValue {
  agents: SchoolAgentConfig[];
  executions: AgentExecutionRecord[];
  auditLogs: AgentAuditLogEntry[];
  setAgentAdminStatus: (agentId: SchoolAgentId, status: AgentAdminStatus) => void;
  updateRoleAccess: (
    agentId: SchoolAgentId,
    role: Exclude<InternalRole, "principal">,
    access: AgentAccessLevel
  ) => void;
  toggleApprovalPolicy: (agentId: SchoolAgentId, actionKey: string, required: boolean) => void;
  updateMaxExecutions: (agentId: SchoolAgentId, limit: number) => void;
  submitAgentRequest: (params: {
    agentId: SchoolAgentId;
    actionKey: string;
    purpose: string;
    message: string;
  }) => Promise<{ ok: boolean; status: AgentExecutionRecord["status"]; detail: string }>;
  reviewApproval: (executionId: string, decision: "approved" | "rejected", note?: string) => void;
  resetAgentRegistry: () => void;
}

const AgentContext = createContext<AgentContextValue | null>(null);

export function AgentProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const [agents, setAgents] = useState<SchoolAgentConfig[]>(INITIAL_SCHOOL_AGENTS);
  const [executions, setExecutions] = useState<AgentExecutionRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AgentAuditLogEntry[]>([]);

  useEffect(() => {
    const storedAgents = readStorage<SchoolAgentConfig[] | null>(AGENT_STORAGE_KEYS.AGENTS, null);
    const storedExecs = readStorage<AgentExecutionRecord[] | null>(
      AGENT_STORAGE_KEYS.EXECUTIONS,
      null
    );
    const storedAudits = readStorage<AgentAuditLogEntry[] | null>(
      AGENT_STORAGE_KEYS.AUDIT_LOGS,
      null
    );

    if (storedAgents && Array.isArray(storedAgents) && storedAgents.length === INITIAL_SCHOOL_AGENTS.length) {
      setAgents(storedAgents);
    }
    if (storedExecs && Array.isArray(storedExecs)) setExecutions(storedExecs);
    if (storedAudits && Array.isArray(storedAudits)) setAuditLogs(storedAudits);
  }, []);

  const persistAgents = useCallback((next: SchoolAgentConfig[]) => {
    setAgents(next);
    writeStorage(AGENT_STORAGE_KEYS.AGENTS, next);
  }, []);

  const persistExecutions = useCallback((next: AgentExecutionRecord[]) => {
    setExecutions(next);
    writeStorage(AGENT_STORAGE_KEYS.EXECUTIONS, next);
  }, []);

  const appendAudit = useCallback(
    (agentId: SchoolAgentId, action: string, details: string) => {
      if (!currentUser || !isInternalRole(currentUser.role)) return;
      const entry: AgentAuditLogEntry = {
        id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        actorUserId: currentUser.id,
        actorName: currentUser.fullName,
        actorRole: currentUser.role,
        agentId,
        action,
        details,
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev].slice(0, 100);
        writeStorage(AGENT_STORAGE_KEYS.AUDIT_LOGS, next);
        return next;
      });
    },
    [currentUser]
  );

  const setAgentAdminStatus = useCallback(
    (agentId: SchoolAgentId, status: AgentAdminStatus) => {
      if (!hasPermission(currentUser, "ai_agents:configure")) return;
      const next = agents.map((a) =>
        a.id === agentId ? { ...a, adminStatus: status } : a
      );
      persistAgents(next);
      appendAudit(agentId, "STATUS_CHANGED", `Agent set to ${status}.`);
    },
    [currentUser, agents, persistAgents, appendAudit]
  );

  const updateRoleAccess = useCallback(
    (
      agentId: SchoolAgentId,
      role: Exclude<InternalRole, "principal">,
      access: AgentAccessLevel
    ) => {
      if (!hasPermission(currentUser, "ai_agents:configure")) return;
      const next = agents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              roleAccess: {
                ...a.roleAccess,
                [role]: { ...a.roleAccess[role], access },
              },
            }
          : a
      );
      persistAgents(next);
      appendAudit(agentId, "ROLE_PERMISSION_UPDATED", `${role} access updated to '${access}'.`);
    },
    [currentUser, agents, persistAgents, appendAudit]
  );

  const toggleApprovalPolicy = useCallback(
    (agentId: SchoolAgentId, actionKey: string, required: boolean) => {
      if (!hasPermission(currentUser, "ai_agents:configure")) return;
      const next = agents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              approvalPolicies: a.approvalPolicies.map((p) =>
                p.actionKey === actionKey ? { ...p, requiresApproval: required } : p
              ),
            }
          : a
      );
      persistAgents(next);
      appendAudit(
        agentId,
        "APPROVAL_POLICY_UPDATED",
        `Approval requirement for '${actionKey}' set to ${required ? "Required" : "Optional"}.`
      );
    },
    [currentUser, agents, persistAgents, appendAudit]
  );

  const updateMaxExecutions = useCallback(
    (agentId: SchoolAgentId, limit: number) => {
      if (!hasPermission(currentUser, "ai_agents:configure")) return;
      const safeLimit = Math.max(1, Math.min(500, Math.round(limit)));
      const next = agents.map((a) =>
        a.id === agentId ? { ...a, maxExecutionsPerHour: safeLimit } : a
      );
      persistAgents(next);
      appendAudit(agentId, "EXECUTION_LIMIT_UPDATED", `Hourly execution cap set to ${safeLimit}.`);
    },
    [currentUser, agents, persistAgents, appendAudit]
  );

  const submitAgentRequest = useCallback(
    async (params: {
      agentId: SchoolAgentId;
      actionKey: string;
      purpose: string;
      message: string;
    }) => {
      if (!currentUser || !isInternalRole(currentUser.role)) {
        return {
          ok: false,
          status: "rejected" as const,
          detail: "Forbidden: your account cannot invoke internal AI agents.",
        };
      }

      const agent = agents.find((a) => a.id === params.agentId);
      if (!agent) {
        return { ok: false, status: "failed" as const, detail: "Agent not found in registry." };
      }

      if (!canAccessAgent(currentUser, agent)) {
        return {
          ok: false,
          status: "rejected" as const,
          detail: `Your role (${currentUser.role}) is not authorized to use ${agent.name}.`,
        };
      }

      if (agent.adminStatus === "inactive") {
        return {
          ok: false,
          status: "failed" as const,
          detail: `${agent.name} is currently deactivated by the Principal. New executions are disabled.`,
        };
      }

      const startedAt = new Date().toISOString();
      const execId = `exec-${Date.now().toString(36)}`;
      const localPolicy = agent.approvalPolicies.find((p) => p.actionKey === params.actionKey);

      // Call the guarded backend route handler
      try {
        const res = await fetch("/api/agents/execute", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-preview-user-id": currentUser.id,
          },
          body: JSON.stringify({
            agentId: params.agentId,
            actionKey: params.actionKey,
            message: params.message,
          }),
        });

        const data = (await res.json()) as {
          status?: string;
          resultSummary?: string;
          error?: string;
          message?: string;
        };

        // Honor Principal-configured approval toggles even in preview
        const requiresApproval =
          localPolicy?.requiresApproval || res.status === 202 || data.status === "awaiting_approval";

        if (requiresApproval) {
          const rec: AgentExecutionRecord = {
            id: execId,
            agentId: agent.id,
            agentName: agent.name,
            executedByUserId: currentUser.id,
            executedByName: currentUser.fullName,
            executedByRole: currentUser.role,
            purpose: params.purpose,
            actionKey: params.actionKey,
            inputSummary: params.message.slice(0, 140),
            status: "awaiting_approval",
            approvalStatus: "pending",
            startedAt,
            completedAt: null,
          };
          persistExecutions([rec, ...executions]);
          persistAgents(
            agents.map((a) =>
              a.id === agent.id
                ? { ...a, lastExecutionAt: startedAt, lastExecutionStatus: "awaiting_approval" }
                : a
            )
          );
          appendAudit(agent.id, "APPROVAL_QUEUED", `Execution ${execId} queued for Principal review.`);
          return {
            ok: false,
            status: "awaiting_approval" as const,
            detail:
              data.message ??
              `Queued for Principal approval (${execId}) because '${localPolicy?.label ?? params.actionKey}' requires human review.`,
          };
        }

        if (!res.ok) {
          const completedAt = new Date().toISOString();
          const rec: AgentExecutionRecord = {
            id: execId,
            agentId: agent.id,
            agentName: agent.name,
            executedByUserId: currentUser.id,
            executedByName: currentUser.fullName,
            executedByRole: currentUser.role,
            purpose: params.purpose,
            actionKey: params.actionKey,
            inputSummary: params.message.slice(0, 140),
            status: "failed",
            approvalStatus: "not_required",
            startedAt,
            completedAt,
            errorDetails: data.error ?? `HTTP ${res.status}`,
          };
          persistExecutions([rec, ...executions]);
          persistAgents(
            agents.map((a) =>
              a.id === agent.id
                ? { ...a, lastExecutionAt: completedAt, lastExecutionStatus: "failed" }
                : a
            )
          );
          return {
            ok: false,
            status: "failed" as const,
            detail: data.error ?? `Execution blocked (HTTP ${res.status}).`,
          };
        }

        const completedAt = new Date().toISOString();
        const rec: AgentExecutionRecord = {
          id: execId,
          agentId: agent.id,
          agentName: agent.name,
          executedByUserId: currentUser.id,
          executedByName: currentUser.fullName,
          executedByRole: currentUser.role,
          purpose: params.purpose,
          actionKey: params.actionKey,
          inputSummary: params.message.slice(0, 140),
          status: "completed",
          approvalStatus: "not_required",
          startedAt,
          completedAt,
          resultSummary: data.resultSummary,
        };
        persistExecutions([rec, ...executions]);
        persistAgents(
          agents.map((a) =>
            a.id === agent.id
              ? { ...a, lastExecutionAt: completedAt, lastExecutionStatus: "completed" }
              : a
          )
        );
        return {
          ok: true,
          status: "completed" as const,
          detail: data.resultSummary ?? "Completed.",
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Network error invoking /api/agents/execute";
        return { ok: false, status: "failed" as const, detail: msg };
      }
    },
    [currentUser, agents, executions, persistExecutions, persistAgents, appendAudit]
  );

  const reviewApproval = useCallback(
    (executionId: string, decision: "approved" | "rejected", note?: string) => {
      if (!hasPermission(currentUser, "ai_agents:configure")) return;
      const target = executions.find((e) => e.id === executionId);
      if (!target) return;

      const now = new Date().toISOString();
      const next = executions.map((e) =>
        e.id === executionId
          ? {
              ...e,
              status:
                decision === "rejected"
                  ? ("rejected" as const)
                  : ("failed" as const),
              approvalStatus: decision,
              approvedBy: currentUser?.fullName,
              approvalNote:
                note?.trim() ||
                (decision === "approved"
                  ? "Approved by Principal; external AI framework not yet connected to dispatch."
                  : "Rejected by Principal."),
              completedAt: now,
              errorDetails:
                decision === "approved"
                  ? "Approved, but execution halted honestly: external AI framework endpoint is not configured."
                  : undefined,
            }
          : e
      );
      persistExecutions(next);
      appendAudit(
        target.agentId,
        decision === "approved" ? "EXECUTION_APPROVED" : "EXECUTION_REJECTED",
        `Execution ${executionId} ${decision} by ${currentUser?.fullName}.`
      );
    },
    [currentUser, executions, persistExecutions, appendAudit]
  );

  const resetAgentRegistry = useCallback(() => {
    if (!hasPermission(currentUser, "ai_agents:configure")) return;
    persistAgents(INITIAL_SCHOOL_AGENTS);
    persistExecutions([]);
    setAuditLogs([]);
    writeStorage(AGENT_STORAGE_KEYS.AUDIT_LOGS, []);
  }, [currentUser, persistAgents, persistExecutions]);

  const value = useMemo<AgentContextValue>(
    () => ({
      agents,
      executions,
      auditLogs,
      setAgentAdminStatus,
      updateRoleAccess,
      toggleApprovalPolicy,
      updateMaxExecutions,
      submitAgentRequest,
      reviewApproval,
      resetAgentRegistry,
    }),
    [
      agents,
      executions,
      auditLogs,
      setAgentAdminStatus,
      updateRoleAccess,
      toggleApprovalPolicy,
      updateMaxExecutions,
      submitAgentRequest,
      reviewApproval,
      resetAgentRegistry,
    ]
  );

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}

export function useAgents(): AgentContextValue {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error("useAgents must be used inside AgentProvider.");
  return ctx;
}
