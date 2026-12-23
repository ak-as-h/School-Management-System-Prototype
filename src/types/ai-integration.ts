import type { UserRole } from "./auth";

export type SchoolAgentId =
  | "zoya"
  | "ancy"
  | "nila"
  | "mark"
  | "meera"
  | "tara"
  | "amy";

export type InternalRole = Extract<
  UserRole,
  "principal" | "teacher" | "office" | "accountant"
>;

export type AgentAccessLevel =
  | "none"
  | "full"
  | "limited"
  | "finance_communication"
  | "hr_authorized_only";

export type AgentAdminStatus = "active" | "inactive";

export type AgentConnectionStatus = "awaiting_framework" | "connected" | "error";

export type AgentExecutionStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "awaiting_approval"
  | "rejected";

export type ApprovalStatus = "not_required" | "pending" | "approved" | "rejected";

export interface AgentActionPolicy {
  actionKey: string;
  label: string;
  description: string;
  requiresApproval: boolean;
}

export interface AgentModuleBinding {
  moduleName: string;
  scopeNote: string;
  frameworkToolMapped: boolean;
  mappedToolId: string | null;
}

export interface AgentRolePolicy {
  access: AgentAccessLevel;
  scopeDescription: string;
}

export interface SchoolAgentConfig {
  id: SchoolAgentId;
  name: string;
  title: string;
  shortDescription: string;
  schoolResponsibilities: string[];
  adminStatus: AgentAdminStatus;
  connectionStatus: AgentConnectionStatus;
  /** Exact framework tool IDs discovered when connected (empty until framework repo/API is attached). */
  connectedTools: string[];
  /** School module boundaries prepared to map to existing framework tools. */
  moduleBindings: AgentModuleBinding[];
  roleAccess: Record<InternalRole, AgentRolePolicy>;
  approvalPolicies: AgentActionPolicy[];
  maxExecutionsPerHour: number;
  lastExecutionAt: string | null;
  lastExecutionStatus: AgentExecutionStatus | null;
}

export interface AgentExecutionRecord {
  id: string;
  agentId: SchoolAgentId;
  agentName: string;
  executedByUserId: string;
  executedByName: string;
  executedByRole: InternalRole;
  purpose: string;
  actionKey: string;
  inputSummary: string;
  status: AgentExecutionStatus;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvalNote?: string;
  startedAt: string;
  completedAt: string | null;
  resultSummary?: string;
  errorDetails?: string;
}

export interface AgentAuditLogEntry {
  id: string;
  timestamp: string;
  actorUserId: string;
  actorName: string;
  actorRole: InternalRole;
  agentId: SchoolAgentId;
  action: string;
  details: string;
}

export interface AgentFrameworkHealth {
  configured: boolean;
  endpointConfigured: boolean;
  mode: "disconnected" | "connected";
  reason: string;
}
