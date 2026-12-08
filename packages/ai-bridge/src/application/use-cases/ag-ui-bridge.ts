// © 2026 diplez. All rights reserved.
import type { AgUiTranslator, UiCommand } from "../../domain/ag-ui/translate.js";
import type {
  MarkdownTarget,
  PhaseTarget,
  ReasoningTarget,
  TimelineTarget,
  ToolCallFactory,
  ToolCallTarget,
} from "../ports/targets.js";

/** Componentes a los que el puente lleva los eventos. Todos son opcionales. */
export interface BridgeTargets {
  readonly markdown?: MarkdownTarget | null;
  readonly reasoning?: ReasoningTarget | null;
  readonly timeline?: TimelineTarget | null;
  readonly orb?: PhaseTarget | null;
  readonly tools?: ToolCallFactory | null;
}

/**
 * Caso de uso: aplica a los componentes las acciones que salen de cada evento. Relaciona las
 * claves de la traducción con los ids que devuelven los componentes (pasos, eventos) y con las
 * tarjetas de herramienta creadas.
 */
export class AgUiBridge {
  private readonly ids = new Map<string, string>();
  private readonly tools = new Map<string, ToolCallTarget>();

  constructor(
    private readonly translator: AgUiTranslator,
    private readonly targets: BridgeTargets,
    private readonly onUnhandled?: (event: unknown) => void,
  ) {}

  /** Procesa un evento AG-UI. Los que el puente no traduce van a `onUnhandled`. */
  handle(event: unknown): void {
    if (!this.translator.handles(event)) {
      this.onUnhandled?.(event);
      return;
    }
    for (const command of this.translator.translate(event)) this.apply(command);
  }

  private apply(command: UiCommand): void {
    const { markdown, reasoning, timeline, orb, tools } = this.targets;
    switch (command.target) {
      case "orb":
        if (orb) orb.phase = command.phase;
        return;
      case "markdown":
        if (!markdown) return;
        if (command.op === "append") markdown.appendText(command.text);
        else markdown.streaming = command.value;
        return;
      case "reasoning":
        if (!reasoning) return;
        switch (command.op) {
          case "start":
            this.ids.set(command.key, reasoning.addStep(command.title, { status: "running" }));
            return;
          case "detail":
            this.withId(command.key, (id) => reasoning.appendDetail(id, command.delta));
            return;
          case "end":
            this.withId(command.key, (id) => reasoning.updateStep(id, { status: command.status }));
            return;
          case "finish":
            reasoning.finish();
            return;
        }
        return;
      case "tool": {
        if (!tools) return;
        if (command.op === "start") {
          this.tools.set(command.key, tools.create(command.name));
          return;
        }
        const tool = this.tools.get(command.key);
        if (!tool) return;
        if (command.op === "args") tool.appendArgs(command.delta);
        else if (command.op === "run") tool.run();
        else if (command.op === "result") tool.complete(command.content);
        else tool.fail(command.message);
        return;
      }
      case "timeline":
        if (!timeline) return;
        if (command.op === "add") {
          const id = timeline.addEvent({
            kind: command.kind,
            title: command.title,
            status: command.status,
            ...(command.detail === undefined ? {} : { detail: command.detail }),
            ...(command.at === undefined ? {} : { at: command.at }),
          });
          this.ids.set(`timeline/${command.key}`, id);
        } else {
          this.withId(`timeline/${command.key}`, (id) =>
            timeline.updateEvent(id, {
              status: command.status,
              ...(command.detail === undefined ? {} : { detail: command.detail }),
            }),
          );
        }
        return;
    }
  }

  private withId(key: string, action: (id: string) => void): void {
    const id = this.ids.get(key);
    if (id !== undefined) action(id);
  }
}
