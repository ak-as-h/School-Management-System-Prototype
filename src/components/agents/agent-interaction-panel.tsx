"use client";

import React, { useState } from "react";
import { AlertCircle, Clock, Send, ShieldAlert } from "lucide-react";
import { useAgents } from "@/context/agent-context";
import { useAuth } from "@/context/auth-context";
import { isInternalRole } from "@/lib/rbac";
import type { AgentExecutionStatus, SchoolAgentConfig } from "@/types/ai-integration";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface InteractionMessage {
  id: string;
  sender: "user" | "system";
  status?: AgentExecutionStatus;
  text: string;
  timestamp: string;
}

export function AgentInteractionPanel({ agent }: { agent: SchoolAgentConfig }) {
  const { currentUser } = useAuth();
  const { submitAgentRequest } = useAgents();

  const [actionKey, setActionKey] = useState(
    agent.approvalPolicies[agent.approvalPolicies.length - 1]?.actionKey ?? "general_query"
  );
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [messages, setMessages] = useState<InteractionMessage[]>([]);

  if (!currentUser || !isInternalRole(currentUser.role)) return null;

  const roleScope = agent.roleAccess[currentUser.role];
  const selectedPolicy = agent.approvalPolicies.find((p) => p.actionKey === actionKey);
  const isDisabled = agent.adminStatus === "inactive";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || submitting) return;

    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed, timestamp: nowLabel },
    ]);
    setInput("");
    setSubmitting(true);

    const res = await submitAgentRequest({
      agentId: agent.id,
      actionKey,
      purpose: selectedPolicy?.label ?? actionKey,
      message: trimmed,
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}`,
        sender: "system",
        status: res.status,
        text: res.detail,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setSubmitting(false);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Header identity */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">{agent.name}</h3>
            <span className="text-xs text-slate-500">· {agent.title}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Authorized Scope: <strong className="text-slate-700">{roleScope.scopeDescription}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={agent.adminStatus === "active" ? "success" : "danger"}>
            {agent.adminStatus === "active" ? "Enabled" : "Deactivated"}
          </Badge>
          <Badge variant="warning">Framework Disconnected</Badge>
        </div>
      </div>

      {/* Action selector + approval notice */}
      <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2 text-xs">
          <label htmlFor={`action-${agent.id}`} className="font-medium text-slate-700">
            Operation:
          </label>
          <select
            id={`action-${agent.id}`}
            value={actionKey}
            onChange={(e) => setActionKey(e.target.value)}
            className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs focus:border-[#0f2942] focus:outline-none"
          >
            {agent.approvalPolicies.map((p) => (
              <option key={p.actionKey} value={p.actionKey}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        {selectedPolicy?.requiresApproval ? (
          <Badge variant="warning">
            <ShieldAlert className="h-3 w-3" />
            Principal approval required
          </Badge>
        ) : (
          <Badge variant="neutral">Direct request (no approval gate)</Badge>
        )}
      </div>

      {/* Conversation area */}
      <div className="min-h-[200px] max-h-[320px] space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
            <p className="font-medium text-slate-700">
              No requests sent to {agent.name} yet.
            </p>
            <p className="mt-1 leading-relaxed">
              Submitting an approval-gated action records an <strong>Awaiting Approval</strong> item for the Principal. Submitting a direct request tests the guarded <code className="rounded bg-slate-200 px-1 py-0.5 text-[10px]">/api/agents/execute</code> endpoint and honestly reports that the external AI framework is not yet connected (no fake reply is generated).
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={
                m.sender === "user"
                  ? "ml-auto max-w-[85%] rounded-lg bg-[#0f2942] px-3.5 py-2.5 text-xs text-white"
                  : "mr-auto max-w-[90%] rounded-lg border px-3.5 py-2.5 text-xs " +
                    (m.status === "awaiting_approval"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : m.status === "completed"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-900")
              }
            >
              {m.sender === "system" ? (
                <div className="mb-1 flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[10px]">
                  {m.status === "awaiting_approval" ? (
                    <Clock className="h-3 w-3" />
                  ) : (
                    <AlertCircle className="h-3 w-3" />
                  )}
                  {m.status?.replace("_", " ")}
                </div>
              ) : null}
              <p className="leading-relaxed">{m.text}</p>
              <p
                className={
                  m.sender === "user"
                    ? "mt-1 text-right text-[10px] text-slate-300"
                    : "mt-1 text-[10px] opacity-70"
                }
              >
                {m.timestamp}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-100 px-4 py-3"
      >
        <input
          type="text"
          disabled={isDisabled || submitting}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isDisabled
              ? `${agent.name} is deactivated by the Principal`
              : `Enter a scoped request for ${agent.name}...`
          }
          className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15 disabled:bg-slate-100"
        />
        <Button type="submit" size="sm" disabled={isDisabled || submitting || !input.trim()}>
          <Send className="h-3.5 w-3.5" />
          {submitting ? "Sending..." : "Submit"}
        </Button>
      </form>
    </div>
  );
}
