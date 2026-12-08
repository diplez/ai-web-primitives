// © 2026 diplez. All rights reserved.

/**
 * Eventos del protocolo AG-UI 1.0 que entiende el puente. Los nombres (`type`) y los campos son
 * los del protocolo: `RUN_STARTED`, `TEXT_MESSAGE_CONTENT`, `toolCallId`… Los eventos que no
 * aparecen aquí (estado, actividad, `RAW`, `CUSTOM`) se reenvían a `onUnhandled` sin cambios.
 */
export interface AgUiEventBase {
  readonly type: string;
  /** Instante del evento en ms, si el agente lo envía. */
  readonly timestamp?: number;
}

export type AgUiRole = "developer" | "system" | "assistant" | "user" | "tool" | "reasoning";

export type AgUiEvent =
  | (AgUiEventBase & {
      readonly type: "RUN_STARTED";
      readonly threadId?: string;
      readonly runId?: string;
    })
  | (AgUiEventBase & { readonly type: "RUN_FINISHED" })
  | (AgUiEventBase & {
      readonly type: "RUN_ERROR";
      readonly message: string;
      readonly code?: string;
    })
  | (AgUiEventBase & { readonly type: "STEP_STARTED"; readonly stepName: string })
  | (AgUiEventBase & { readonly type: "STEP_FINISHED"; readonly stepName: string })
  | (AgUiEventBase & {
      readonly type: "TEXT_MESSAGE_START";
      readonly messageId: string;
      readonly role?: AgUiRole;
    })
  | (AgUiEventBase & {
      readonly type: "TEXT_MESSAGE_CONTENT";
      readonly messageId: string;
      readonly delta: string;
    })
  | (AgUiEventBase & { readonly type: "TEXT_MESSAGE_END"; readonly messageId: string })
  | (AgUiEventBase & {
      readonly type: "TEXT_MESSAGE_CHUNK";
      readonly messageId?: string;
      readonly role?: AgUiRole;
      readonly delta?: string;
    })
  | (AgUiEventBase & {
      readonly type: "TOOL_CALL_START";
      readonly toolCallId: string;
      readonly toolCallName: string;
      readonly parentMessageId?: string;
    })
  | (AgUiEventBase & {
      readonly type: "TOOL_CALL_ARGS";
      readonly toolCallId: string;
      readonly delta: string;
    })
  | (AgUiEventBase & { readonly type: "TOOL_CALL_END"; readonly toolCallId: string })
  | (AgUiEventBase & {
      readonly type: "TOOL_CALL_RESULT";
      readonly toolCallId: string;
      readonly content: string;
      readonly messageId?: string;
    })
  | (AgUiEventBase & {
      readonly type: "TOOL_CALL_CHUNK";
      readonly toolCallId?: string;
      readonly toolCallName?: string;
      readonly delta?: string;
    })
  | (AgUiEventBase & { readonly type: "REASONING_START"; readonly messageId: string })
  | (AgUiEventBase & { readonly type: "REASONING_MESSAGE_START"; readonly messageId: string })
  | (AgUiEventBase & {
      readonly type: "REASONING_MESSAGE_CONTENT";
      readonly messageId: string;
      readonly delta: string;
    })
  | (AgUiEventBase & { readonly type: "REASONING_MESSAGE_END"; readonly messageId: string })
  | (AgUiEventBase & {
      readonly type: "REASONING_MESSAGE_CHUNK";
      readonly messageId?: string;
      readonly delta?: string;
    })
  | (AgUiEventBase & { readonly type: "REASONING_END"; readonly messageId: string })
  | (AgUiEventBase & {
      readonly type: "SUBAGENT_STARTED";
      readonly subagentRunId: string;
      readonly name?: string;
      readonly description?: string;
    })
  | (AgUiEventBase & { readonly type: "SUBAGENT_FINISHED"; readonly subagentRunId: string })
  | (AgUiEventBase & {
      readonly type: "SUBAGENT_ERROR";
      readonly subagentRunId: string;
      readonly message?: string;
    });

/** Tipos de evento que el puente traduce a los componentes. */
export const HANDLED_EVENT_TYPES: ReadonlySet<string> = new Set<AgUiEvent["type"]>([
  "RUN_STARTED",
  "RUN_FINISHED",
  "RUN_ERROR",
  "STEP_STARTED",
  "STEP_FINISHED",
  "TEXT_MESSAGE_START",
  "TEXT_MESSAGE_CONTENT",
  "TEXT_MESSAGE_END",
  "TEXT_MESSAGE_CHUNK",
  "TOOL_CALL_START",
  "TOOL_CALL_ARGS",
  "TOOL_CALL_END",
  "TOOL_CALL_RESULT",
  "TOOL_CALL_CHUNK",
  "REASONING_START",
  "REASONING_MESSAGE_START",
  "REASONING_MESSAGE_CONTENT",
  "REASONING_MESSAGE_END",
  "REASONING_MESSAGE_CHUNK",
  "REASONING_END",
  "SUBAGENT_STARTED",
  "SUBAGENT_FINISHED",
  "SUBAGENT_ERROR",
]);

/** `true` si el valor parece un evento AG-UI (un objeto con `type` en texto). */
export function isAgUiEventLike(value: unknown): value is AgUiEventBase {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}
