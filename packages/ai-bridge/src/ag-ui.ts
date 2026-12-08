// © 2026 diplez. All rights reserved.
// Adaptador AG-UI: conecta los eventos de un agente con los componentes de diplez.

export { connectAgUi } from "./composition/connect-ag-ui.js";
export type { AgUiConnection, ConnectAgUiOptions } from "./composition/connect-ag-ui.js";
export type { AgUiEvent, AgUiRole } from "./domain/ag-ui/events.js";
export { AgUiTranslator } from "./domain/ag-ui/translate.js";
export type {
  BridgeLabels,
  BridgePhase,
  TimelineKind,
  UiCommand,
} from "./domain/ag-ui/translate.js";
export type {
  MarkdownTarget,
  PhaseTarget,
  ReasoningTarget,
  TimelineTarget,
  ToolCallFactory,
  ToolCallTarget,
} from "./application/ports/targets.js";
export type { AgUiEventSource, ObservableLike } from "./infrastructure/stream/event-source.js";
export { readEvents } from "./infrastructure/stream/event-source.js";
export { ENGLISH_BRIDGE_LABELS, SPANISH_BRIDGE_LABELS } from "./infrastructure/i18n/labels.js";
