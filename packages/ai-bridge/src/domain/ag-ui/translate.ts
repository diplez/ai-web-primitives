// © 2026 diplez. All rights reserved.
import { isAgUiEventLike, type AgUiEvent, type AgUiRole, HANDLED_EVENT_TYPES } from "./events.js";

/** Fase del orbe de pensamiento (las de `<dz-thinking-orb>`). */
export type BridgePhase = "idle" | "analyzing" | "searching" | "generating" | "done";

/** Tipo de evento de la línea de tiempo (los de `<dz-agent-timeline>`). */
export type TimelineKind = "message" | "tool" | "decision" | "file" | "error" | "checkpoint";

/**
 * Acción sobre un componente, resultado de traducir un evento. Las claves (`key`) identifican
 * cada paso, herramienta o evento a lo largo de la ejecución; quien aplica las acciones las
 * relaciona con los ids que devuelven los componentes.
 */
export type UiCommand =
  | { readonly target: "orb"; readonly phase: BridgePhase }
  | { readonly target: "markdown"; readonly op: "append"; readonly text: string }
  | { readonly target: "markdown"; readonly op: "streaming"; readonly value: boolean }
  | {
      readonly target: "reasoning";
      readonly op: "start";
      readonly key: string;
      readonly title: string;
    }
  | {
      readonly target: "reasoning";
      readonly op: "detail";
      readonly key: string;
      readonly delta: string;
    }
  | {
      readonly target: "reasoning";
      readonly op: "end";
      readonly key: string;
      readonly status: "done" | "error";
    }
  | { readonly target: "reasoning"; readonly op: "finish" }
  | { readonly target: "tool"; readonly op: "start"; readonly key: string; readonly name: string }
  | { readonly target: "tool"; readonly op: "args"; readonly key: string; readonly delta: string }
  | { readonly target: "tool"; readonly op: "run"; readonly key: string }
  | {
      readonly target: "tool";
      readonly op: "result";
      readonly key: string;
      readonly content: string;
    }
  | { readonly target: "tool"; readonly op: "fail"; readonly key: string; readonly message: string }
  | {
      readonly target: "timeline";
      readonly op: "add";
      readonly key: string;
      readonly kind: TimelineKind;
      readonly title: string;
      readonly detail?: string;
      readonly status: "running" | "done" | "error";
      readonly at?: number;
    }
  | {
      readonly target: "timeline";
      readonly op: "update";
      readonly key: string;
      readonly status: "done" | "error";
      readonly detail?: string;
    };

/** Textos que el puente pone en los componentes. */
export interface BridgeLabels {
  /** Paso de razonamiento del modelo. */
  readonly thinking: string;
  /** Evento de la línea de tiempo mientras el modelo escribe la respuesta. */
  readonly answering: string;
  /** Evento de la línea de tiempo cuando la ejecución falla. */
  readonly runFailed: string;
  /** Subagente; `{name}` se reemplaza por su nombre. */
  readonly subagent: string;
  /** Nombre de una herramienta que llegó sin nombre. */
  readonly unnamedTool: string;
}

/** Largo máximo del resumen del resultado de una herramienta en la línea de tiempo. */
const RESULT_SUMMARY_LENGTH = 120;

/**
 * Traduce eventos AG-UI a acciones sobre los componentes. Recuerda lo necesario entre eventos
 * (mensajes abiertos, herramientas en curso…) pero no toca el DOM: es lógica pura y testeable.
 */
export class AgUiTranslator {
  private answerStarted = false;
  private readonly ignoredMessages = new Set<string>();
  private readonly openMessages = new Set<string>();
  private readonly openReasoning = new Set<string>();
  private readonly openSteps = new Set<string>();
  private readonly startedTools = new Set<string>();
  private readonly endedTools = new Set<string>();
  private readonly openTimeline = new Set<string>();
  private lastChunkMessage: string | null = null;
  private lastChunkReasoning: string | null = null;
  private lastChunkTool: string | null = null;

  constructor(private readonly labels: BridgeLabels) {}

  /** `true` si el evento es de un tipo que el puente traduce. */
  handles(event: unknown): event is AgUiEvent {
    return isAgUiEventLike(event) && HANDLED_EVENT_TYPES.has(event.type);
  }

  translate(event: AgUiEvent): UiCommand[] {
    const at = typeof event.timestamp === "number" ? event.timestamp : undefined;
    switch (event.type) {
      case "RUN_STARTED":
        this.answerStarted = false;
        return [{ target: "orb", phase: "analyzing" }];
      case "RUN_FINISHED":
        return [
          ...this.closeOpen("done"),
          { target: "reasoning", op: "finish" },
          { target: "orb", phase: "done" },
        ];
      case "RUN_ERROR":
        return this.runError(event.message, at);

      case "STEP_STARTED":
        return this.startStep(event.stepName, at);
      case "STEP_FINISHED":
        return this.endStep(event.stepName);

      case "TEXT_MESSAGE_START":
        return this.startMessage(event.messageId, event.role, at);
      case "TEXT_MESSAGE_CONTENT":
        return this.messageContent(event.messageId, event.delta, at);
      case "TEXT_MESSAGE_END":
        return this.endMessage(event.messageId);
      case "TEXT_MESSAGE_CHUNK": {
        const id = event.messageId ?? this.lastChunkMessage;
        if (!id) return [];
        const commands: UiCommand[] = [];
        if (id !== this.lastChunkMessage && this.lastChunkMessage) {
          commands.push(...this.endMessage(this.lastChunkMessage));
        }
        this.lastChunkMessage = id;
        if (!this.openMessages.has(id) && !this.ignoredMessages.has(id)) {
          commands.push(...this.startMessage(id, event.role, at));
        }
        if (event.delta) commands.push(...this.messageContent(id, event.delta, at));
        return commands;
      }

      case "TOOL_CALL_START":
        return this.startTool(event.toolCallId, event.toolCallName, at);
      case "TOOL_CALL_ARGS":
        return this.toolArgs(event.toolCallId, event.delta, at);
      case "TOOL_CALL_END":
        if (!this.startedTools.has(event.toolCallId) || this.endedTools.has(event.toolCallId))
          return [];
        this.endedTools.add(event.toolCallId);
        return [{ target: "tool", op: "run", key: toolKey(event.toolCallId) }];
      case "TOOL_CALL_RESULT":
        return this.toolResult(event.toolCallId, event.content, at);
      case "TOOL_CALL_CHUNK": {
        const id = event.toolCallId ?? this.lastChunkTool;
        if (!id) return [];
        this.lastChunkTool = id;
        const commands: UiCommand[] = [];
        if (!this.startedTools.has(id))
          commands.push(...this.startTool(id, event.toolCallName, at));
        if (event.delta) commands.push(...this.toolArgs(id, event.delta, at));
        return commands;
      }

      case "REASONING_START":
        return [{ target: "orb", phase: "analyzing" }];
      case "REASONING_MESSAGE_START":
        return this.startReasoning(event.messageId, at);
      case "REASONING_MESSAGE_CONTENT":
        return this.reasoningContent(event.messageId, event.delta, at);
      case "REASONING_MESSAGE_END":
        return this.endReasoning(event.messageId);
      case "REASONING_MESSAGE_CHUNK": {
        const id = event.messageId ?? this.lastChunkReasoning;
        if (!id) return [];
        this.lastChunkReasoning = id;
        // Un delta vacío cierra el mensaje.
        if (event.delta === "" || event.delta === undefined) return this.endReasoning(id);
        return this.reasoningContent(id, event.delta, at);
      }
      case "REASONING_END":
        return [...this.openReasoning].flatMap((id) => this.endReasoning(id));

      case "SUBAGENT_STARTED": {
        const key = `subagent:${event.subagentRunId}`;
        this.openTimeline.add(key);
        return [
          {
            target: "timeline",
            op: "add",
            key,
            kind: "checkpoint",
            title: this.labels.subagent.replace("{name}", event.name ?? event.subagentRunId),
            ...(event.description ? { detail: event.description } : {}),
            status: "running",
            ...(at === undefined ? {} : { at }),
          },
        ];
      }
      case "SUBAGENT_FINISHED":
        return this.closeTimeline(`subagent:${event.subagentRunId}`, "done");
      case "SUBAGENT_ERROR":
        return this.closeTimeline(`subagent:${event.subagentRunId}`, "error", event.message);
    }
  }

  // ---- Mensajes de texto ---------------------------------------------------------------------

  private startMessage(
    id: string,
    role: AgUiRole | undefined,
    at: number | undefined,
  ): UiCommand[] {
    // Solo la respuesta del asistente va al markdown; los mensajes del usuario o del sistema no.
    if (role !== undefined && role !== "assistant") {
      this.ignoredMessages.add(id);
      return [];
    }
    if (this.openMessages.has(id)) return [];
    this.openMessages.add(id);
    const key = `message:${id}`;
    this.openTimeline.add(key);
    const commands: UiCommand[] = [
      { target: "orb", phase: "generating" },
      { target: "markdown", op: "streaming", value: true },
      {
        target: "timeline",
        op: "add",
        key,
        kind: "message",
        title: this.labels.answering,
        status: "running",
        ...(at === undefined ? {} : { at }),
      },
    ];
    // Dos respuestas en la misma ejecución se separan con un párrafo.
    if (this.answerStarted) commands.push({ target: "markdown", op: "append", text: "\n\n" });
    return commands;
  }

  private messageContent(id: string, delta: string, at: number | undefined): UiCommand[] {
    if (this.ignoredMessages.has(id) || !delta) return [];
    const commands = this.openMessages.has(id) ? [] : this.startMessage(id, undefined, at);
    this.answerStarted = true;
    return [...commands, { target: "markdown", op: "append", text: delta }];
  }

  private endMessage(id: string): UiCommand[] {
    if (!this.openMessages.delete(id)) return [];
    if (this.lastChunkMessage === id) this.lastChunkMessage = null;
    const commands: UiCommand[] = [...this.closeTimeline(`message:${id}`, "done")];
    if (this.openMessages.size === 0)
      commands.push({ target: "markdown", op: "streaming", value: false });
    return commands;
  }

  // ---- Herramientas --------------------------------------------------------------------------

  private startTool(id: string, name: string | undefined, at: number | undefined): UiCommand[] {
    if (this.startedTools.has(id)) return [];
    this.startedTools.add(id);
    const key = toolKey(id);
    const title = name || this.labels.unnamedTool;
    this.openTimeline.add(key);
    return [
      { target: "orb", phase: "searching" },
      { target: "tool", op: "start", key, name: title },
      {
        target: "timeline",
        op: "add",
        key,
        kind: "tool",
        title,
        status: "running",
        ...(at === undefined ? {} : { at }),
      },
    ];
  }

  private toolArgs(id: string, delta: string, at: number | undefined): UiCommand[] {
    if (!delta) return [];
    const commands = this.startedTools.has(id) ? [] : this.startTool(id, undefined, at);
    return [...commands, { target: "tool", op: "args", key: toolKey(id), delta }];
  }

  private toolResult(id: string, content: string, at: number | undefined): UiCommand[] {
    const commands = this.startedTools.has(id) ? [] : this.startTool(id, undefined, at);
    this.endedTools.add(id);
    const text = typeof content === "string" ? content : JSON.stringify(content);
    return [
      ...commands,
      { target: "tool", op: "result", key: toolKey(id), content: text },
      ...this.closeTimeline(toolKey(id), "done", summarize(text)),
      { target: "orb", phase: "analyzing" },
    ];
  }

  // ---- Razonamiento y pasos ------------------------------------------------------------------

  private startReasoning(id: string, at: number | undefined): UiCommand[] {
    if (this.openReasoning.has(id)) return [];
    this.openReasoning.add(id);
    const key = `reasoning:${id}`;
    this.openTimeline.add(key);
    return [
      { target: "orb", phase: "analyzing" },
      { target: "reasoning", op: "start", key, title: this.labels.thinking },
      {
        target: "timeline",
        op: "add",
        key,
        kind: "decision",
        title: this.labels.thinking,
        status: "running",
        ...(at === undefined ? {} : { at }),
      },
    ];
  }

  private reasoningContent(id: string, delta: string, at: number | undefined): UiCommand[] {
    if (!delta) return [];
    const commands = this.openReasoning.has(id) ? [] : this.startReasoning(id, at);
    return [...commands, { target: "reasoning", op: "detail", key: `reasoning:${id}`, delta }];
  }

  private endReasoning(id: string): UiCommand[] {
    if (!this.openReasoning.delete(id)) return [];
    if (this.lastChunkReasoning === id) this.lastChunkReasoning = null;
    return [
      { target: "reasoning", op: "end", key: `reasoning:${id}`, status: "done" },
      ...this.closeTimeline(`reasoning:${id}`, "done"),
    ];
  }

  private startStep(name: string, at: number | undefined): UiCommand[] {
    const key = `step:${name}`;
    if (this.openSteps.has(key)) return [];
    this.openSteps.add(key);
    this.openTimeline.add(key);
    return [
      { target: "reasoning", op: "start", key, title: name },
      {
        target: "timeline",
        op: "add",
        key,
        kind: "checkpoint",
        title: name,
        status: "running",
        ...(at === undefined ? {} : { at }),
      },
    ];
  }

  private endStep(name: string): UiCommand[] {
    const key = `step:${name}`;
    if (!this.openSteps.delete(key)) return [];
    return [
      { target: "reasoning", op: "end", key, status: "done" },
      ...this.closeTimeline(key, "done"),
    ];
  }

  // ---- Cierre --------------------------------------------------------------------------------

  private closeTimeline(key: string, status: "done" | "error", detail?: string): UiCommand[] {
    if (!this.openTimeline.delete(key)) return [];
    return [
      {
        target: "timeline",
        op: "update",
        key,
        status,
        ...(detail === undefined ? {} : { detail }),
      },
    ];
  }

  /** Cierra todo lo que quedó abierto al terminar la ejecución. */
  private closeOpen(status: "done" | "error"): UiCommand[] {
    const commands: UiCommand[] = [];
    for (const id of [...this.openMessages]) commands.push(...this.endMessage(id));
    for (const id of [...this.openReasoning]) {
      this.openReasoning.delete(id);
      commands.push({ target: "reasoning", op: "end", key: `reasoning:${id}`, status });
    }
    for (const key of [...this.openSteps]) {
      this.openSteps.delete(key);
      commands.push({ target: "reasoning", op: "end", key, status });
    }
    // Las herramientas que no devolvieron resultado quedan como están (pueden seguir en curso).
    for (const key of [...this.openTimeline]) {
      if (key.startsWith("tool:")) continue;
      commands.push(...this.closeTimeline(key, status));
    }
    this.lastChunkMessage = null;
    this.lastChunkReasoning = null;
    return commands;
  }

  private runError(message: string, at: number | undefined): UiCommand[] {
    const commands = this.closeOpen("error");
    for (const id of this.startedTools) {
      const key = toolKey(id);
      if (!this.openTimeline.has(key)) continue;
      commands.push(
        { target: "tool", op: "fail", key, message },
        ...this.closeTimeline(key, "error", message),
      );
    }
    commands.push(
      { target: "markdown", op: "streaming", value: false },
      {
        target: "timeline",
        op: "add",
        key: `error:${this.errorCount++}`,
        kind: "error",
        title: this.labels.runFailed,
        detail: message,
        status: "error",
        ...(at === undefined ? {} : { at }),
      },
      { target: "orb", phase: "idle" },
    );
    return commands;
  }

  private errorCount = 0;
}

const toolKey = (id: string): string => `tool:${id}`;

function summarize(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= RESULT_SUMMARY_LENGTH
    ? flat
    : `${flat.slice(0, RESULT_SUMMARY_LENGTH - 1)}…`;
}
