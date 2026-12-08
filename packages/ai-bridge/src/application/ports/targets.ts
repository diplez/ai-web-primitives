// © 2026 diplez. All rights reserved.
import type { BridgePhase, TimelineKind } from "../../domain/ag-ui/translate.js";

// Puertos de salida: lo mínimo que el puente necesita de cada componente. Coinciden con la API
// pública de los componentes de diplez, pero cualquier objeto con estos métodos sirve (por
// ejemplo, un adaptador propio para React o un objeto de prueba).

/** Respuesta en markdown (`<dz-markdown>`). */
export interface MarkdownTarget {
  appendText(delta: string): void;
  streaming: boolean;
}

/** Pasos de razonamiento (`<dz-reasoning>`). */
export interface ReasoningTarget {
  addStep(
    title: string,
    options?: { status?: "pending" | "running" | "done" | "error"; detail?: string },
  ): string;
  updateStep(
    id: string,
    patch: { status?: "pending" | "running" | "done" | "error"; detail?: string },
  ): void;
  appendDetail(id: string, delta: string): void;
  finish(): void;
}

/** Línea de tiempo del agente (`<dz-agent-timeline>`). */
export interface TimelineTarget {
  addEvent(input: {
    kind?: TimelineKind;
    title: string;
    detail?: string;
    status?: "running" | "done" | "error";
    at?: number;
  }): string;
  updateEvent(id: string, patch: { status?: "running" | "done" | "error"; detail?: string }): void;
}

/** Orbe de pensamiento (`<dz-thinking-orb>`) o indicador (`<dz-thinking-indicator>`). */
export interface PhaseTarget {
  phase: BridgePhase;
}

/** Una llamada a herramienta (`<dz-tool-call>`). */
export interface ToolCallTarget {
  name: string;
  appendArgs(delta: string): void;
  run(): void;
  complete(result?: unknown): void;
  fail(error: string): void;
}

/** Crea una tarjeta por cada herramienta que usa el agente. */
export interface ToolCallFactory {
  create(name: string): ToolCallTarget;
}
