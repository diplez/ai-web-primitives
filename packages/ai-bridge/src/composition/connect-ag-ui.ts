// © 2026 diplez. All rights reserved.
import type {
  MarkdownTarget,
  PhaseTarget,
  ReasoningTarget,
  TimelineTarget,
  ToolCallFactory,
} from "../application/ports/targets.js";
import { AgUiBridge } from "../application/use-cases/ag-ui-bridge.js";
import { AgUiTranslator, type BridgeLabels } from "../domain/ag-ui/translate.js";
import { DomToolCallFactory } from "../infrastructure/dom/dom-tool-call-factory.js";
import { ENGLISH_BRIDGE_LABELS, SPANISH_BRIDGE_LABELS } from "../infrastructure/i18n/labels.js";
import {
  isObservableLike,
  readEvents,
  type AgUiEventSource,
} from "../infrastructure/stream/event-source.js";

export interface ConnectAgUiOptions {
  /** Dónde va la respuesta del asistente: un `<dz-markdown>`. */
  readonly markdown?: MarkdownTarget | null;
  /** Dónde van los pasos y el razonamiento: un `<dz-reasoning>`. */
  readonly reasoning?: ReasoningTarget | null;
  /** Dónde va el historial de todo lo que hizo el agente: un `<dz-agent-timeline>`. */
  readonly timeline?: TimelineTarget | null;
  /** Qué muestra la fase del agente: un `<dz-thinking-orb>` o `<dz-thinking-indicator>`. */
  readonly orb?: PhaseTarget | null;
  /**
   * Dónde aparece cada herramienta: un contenedor (se le agrega un `<dz-tool-call>` por llamada)
   * o una fábrica propia.
   */
  readonly toolCalls?: Element | ToolCallFactory | null;
  /** Etiqueta de las tarjetas de herramienta (por defecto `dz-tool-call`). */
  readonly toolCallTag?: string;
  /** Mostrar las tarjetas de herramienta abiertas. */
  readonly toolCallsOpen?: boolean;
  /** Idioma de los textos que agrega el puente (por defecto, inglés). */
  readonly locale?: "en" | "es";
  readonly labels?: Partial<BridgeLabels>;
  /** Recibe los eventos que el puente no usa (estado, actividad, `CUSTOM`, `RAW`…). */
  readonly onUnhandled?: (event: unknown) => void;
}

export interface AgUiConnection {
  /** Procesa un evento AG-UI. */
  handle(event: unknown): void;
  /**
   * Procesa todos los eventos de un origen y resuelve cuando termina: una `Response` de `fetch`
   * con Server-Sent Events, un `ReadableStream`, una lista o iterable asíncrono, o el Observable
   * de `HttpAgent.run()` del cliente oficial.
   */
  consume(source: AgUiEventSource): Promise<void>;
}

/**
 * Conecta un agente compatible con AG-UI a los componentes de diplez: la respuesta, el
 * razonamiento, las herramientas, el historial y la fase se actualizan solos con cada evento.
 *
 * @example
 * const connection = connectAgUi({
 *   markdown: document.querySelector("dz-markdown"),
 *   timeline: document.querySelector("dz-agent-timeline"),
 *   toolCalls: document.querySelector("#tools"),
 * });
 * await connection.consume(await fetch("/agent", { method: "POST", body }));
 */
export function connectAgUi(options: ConnectAgUiOptions): AgUiConnection {
  const labels: BridgeLabels = {
    ...(options.locale === "es" ? SPANISH_BRIDGE_LABELS : ENGLISH_BRIDGE_LABELS),
    ...options.labels,
  };
  const toolCalls = options.toolCalls;
  const tools: ToolCallFactory | null =
    toolCalls && "create" in toolCalls && typeof toolCalls.create === "function"
      ? toolCalls
      : toolCalls
        ? new DomToolCallFactory(toolCalls as Element, options.toolCallTag, options.toolCallsOpen)
        : null;

  const bridge = new AgUiBridge(
    new AgUiTranslator(labels),
    {
      markdown: options.markdown ?? null,
      reasoning: options.reasoning ?? null,
      timeline: options.timeline ?? null,
      orb: options.orb ?? null,
      tools,
    },
    options.onUnhandled,
  );

  return {
    handle: (event) => bridge.handle(event),
    async consume(source) {
      if (isObservableLike(source)) {
        await new Promise<void>((resolve, reject) => {
          source.subscribe({
            next: (event) => bridge.handle(event),
            error: reject,
            complete: resolve,
          });
        });
        return;
      }
      for await (const event of readEvents(source)) bridge.handle(event);
    },
  };
}
