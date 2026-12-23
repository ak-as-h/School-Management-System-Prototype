import type { AgentFrameworkHealth, SchoolAgentId } from "@/types/ai-integration";
import type { InternalRole } from "@/types/ai-integration";

/**
 * Server-side adapter boundary for connecting the existing custom AI agent framework.
 *
 * Zero credentials, API keys, or prompts are hardcoded here.
 * Set AI_FRAMEWORK_BASE_URL (and optionally AI_FRAMEWORK_API_KEY) on the server
 * once the existing agent framework service/repo is attached.
 */
export function getFrameworkHealth(): AgentFrameworkHealth {
  const baseUrl = process.env.AI_FRAMEWORK_BASE_URL?.trim();
  if (!baseUrl) {
    return {
      configured: false,
      endpointConfigured: false,
      mode: "disconnected",
      reason:
        "Existing custom AI agent framework is not present or configured in this workspace. Set AI_FRAMEWORK_BASE_URL on the server and map its exported tool manifest to connect Zoya, Ancy, Nila, Mark, Meera, Tara, and Amy.",
    };
  }

  return {
    configured: true,
    endpointConfigured: true,
    mode: "connected",
    reason: "External AI framework endpoint configured.",
  };
}

export interface InvokeAgentRequest {
  agentId: SchoolAgentId;
  actionKey: string;
  message: string;
  actorUserId: string;
  actorRole: InternalRole;
  allowedModules: string[];
}

export interface InvokeAgentResult {
  ok: boolean;
  code: "OK" | "FRAMEWORK_NOT_CONNECTED" | "UPSTREAM_ERROR";
  resultSummary?: string;
  error?: string;
}

export async function invokeExistingAgent(
  request: InvokeAgentRequest
): Promise<InvokeAgentResult> {
  const baseUrl = process.env.AI_FRAMEWORK_BASE_URL?.trim();
  if (!baseUrl) {
    return {
      ok: false,
      code: "FRAMEWORK_NOT_CONNECTED",
      error:
        "Execution halted honestly: the existing custom AI agent framework is not connected (AI_FRAMEWORK_BASE_URL is not configured). No simulated AI response was generated.",
    };
  }

  try {
    const apiKey = process.env.AI_FRAMEWORK_API_KEY?.trim();
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/agents/${request.agentId}/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        agentId: request.agentId,
        actionKey: request.actionKey,
        input: request.message,
        context: {
          actorUserId: request.actorUserId,
          actorRole: request.actorRole,
          allowedModules: request.allowedModules,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: `Framework responded with HTTP ${res.status}. Check framework service logs.`,
      };
    }

    const payload = (await res.json()) as { summary?: string; output?: string };
    return {
      ok: true,
      code: "OK",
      resultSummary: payload.summary ?? payload.output ?? "Completed by external framework.",
    };
  } catch (err) {
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      error:
        err instanceof Error
          ? `Unable to reach AI framework endpoint: ${err.message}`
          : "Unknown upstream framework error.",
    };
  }
}
