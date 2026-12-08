// © 2026 diplez. All rights reserved.
import type { ToolCallFactory, ToolCallTarget } from "../../application/ports/targets.js";

/**
 * Adaptador de `ToolCallFactory` sobre el DOM: agrega un `<dz-tool-call>` (u otra etiqueta) al
 * contenedor por cada herramienta que usa el agente.
 */
export class DomToolCallFactory implements ToolCallFactory {
  constructor(
    private readonly container: Element,
    private readonly tagName = "dz-tool-call",
    private readonly open = false,
  ) {}

  create(name: string): ToolCallTarget {
    const element = this.container.ownerDocument.createElement(this.tagName) as Element &
      Partial<ToolCallTarget> & { open?: boolean };
    if (typeof element.appendArgs !== "function") {
      throw new Error(
        `<${this.tagName}> is not registered. Import "@diplez/ai-agent-ui/define" (or call defineToolCall()) before connecting the bridge.`,
      );
    }
    element.name = name;
    if (this.open) element.open = true;
    this.container.append(element);
    return element as unknown as ToolCallTarget;
  }
}
