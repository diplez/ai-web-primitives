// © 2026 diplez. All rights reserved.
import { A2uiLitElement } from "@a2ui/web_core/universal";
import { html, nothing } from "lit";
import {
  AGENT_TIMELINE_API,
  APPROVAL_API,
  CITATION_API,
  INTENT_LENS_API,
  MARKDOWN_API,
  REASONING_API,
  THINKING_ORB_API,
  TOOL_CALL_API,
} from "./component-apis.js";

// Elementos A2UI que envuelven a los componentes de diplez. El renderizador de A2UI crea uno por
// cada nodo del catálogo y les pasa las propiedades ya resueltas (`this.controller.props`); cada
// envoltorio las traslada al componente de diplez que dibuja. Los componentes de diplez deben
// estar registrados (con sus `…/define`).

/** Lo que el envoltorio lee del controlador: propiedades resueltas, setters y acciones. */
type Props = Record<string, unknown> & {
  [key: `set${string}`]: ((value: unknown) => void) | undefined;
};

/** Base común: acceso tipado laxo a las propiedades resueltas. */
abstract class DiplezA2uiElement extends A2uiLitElement {
  protected get props(): Props | undefined {
    return this.controller?.props as Props | undefined;
  }

  /** Llama a una acción del agente si la definió. */
  protected fire(name: string): void {
    const action = this.props?.[name];
    if (typeof action === "function") (action as () => void)();
  }

  /** Escribe en el modelo de datos si la propiedad está enlazada a una ruta. */
  protected write(property: string, value: unknown): void {
    const setter = this.props?.[`set${property[0]!.toUpperCase()}${property.slice(1)}`];
    if (typeof setter === "function") setter(value);
  }
}

const text = (value: unknown): string =>
  typeof value === "string" ? value : value == null ? "" : String(value);
const bool = (value: unknown): boolean => value === true;
const num = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export class DzA2uiThinkingOrb extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-thinking-orb";
  protected override readonly api = THINKING_ORB_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-thinking-orb
      .phase=${text(props["phase"]) || "idle"}
      .variant=${text(props["variant"]) || "sphere"}
      ?show-label=${bool(props["showLabel"])}
    ></dz-thinking-orb>`;
  }
}

export class DzA2uiMarkdown extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-markdown";
  protected override readonly api = MARKDOWN_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-markdown
      .content=${text(props["text"])}
      ?streaming=${bool(props["streaming"])}
    ></dz-markdown>`;
  }
}

export class DzA2uiReasoning extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-reasoning";
  protected override readonly api = REASONING_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-reasoning
      .steps=${list(props["steps"])}
      .heading=${text(props["heading"]) || undefined}
      ?open=${bool(props["open"])}
    ></dz-reasoning>`;
  }
}

export class DzA2uiToolCall extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-tool-call";
  protected override readonly api = TOOL_CALL_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-tool-call
      .name=${text(props["name"])}
      .status=${text(props["status"]) || "success"}
      .args=${props["args"] ?? ""}
      .result=${props["result"]}
      .error=${text(props["error"])}
      .duration=${num(props["duration"])}
      ?open=${bool(props["open"])}
    ></dz-tool-call>`;
  }
}

export class DzA2uiAgentTimeline extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-agent-timeline";
  protected override readonly api = AGENT_TIMELINE_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-agent-timeline
      .events=${list(props["events"])}
      ?forkable=${bool(props["forkable"])}
      @dz-fork=${(event: CustomEvent<{ index: number }>) => {
        this.write("forkStep", event.detail.index);
        this.fire("onFork");
      }}
    ></dz-agent-timeline>`;
  }
}

export class DzA2uiApproval extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-approval";
  protected override readonly api = APPROVAL_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    const details = text(props["details"]);
    return html`<dz-approval
      .heading=${text(props["heading"])}
      .tone=${text(props["tone"]) || "neutral"}
      .timeout=${num(props["timeout"])}
      @dz-decision=${(event: CustomEvent<{ decision: string }>) => {
        this.write("decision", event.detail.decision);
        this.fire("onDecide");
      }}
      >${text(props["body"])}${details ? html`<pre slot="details">${details}</pre>` : nothing}</dz-approval
    >`;
  }
}

export class DzA2uiCitation extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-citation";
  protected override readonly api = CITATION_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    return html`<dz-citation
      .index=${text(props["index"])}
      .source=${text(props["source"])}
      .href=${text(props["href"])}
      .snippet=${text(props["snippet"])}
      .confidence=${num(props["confidence"])}
    ></dz-citation>`;
  }
}

export class DzA2uiIntentLens extends DiplezA2uiElement {
  static readonly tagName = "dz-a2ui-intent-lens";
  protected override readonly api = INTENT_LENS_API;
  protected override render() {
    const props = this.props;
    if (!props) return nothing;
    const intent = props["intent"];
    return html`<dz-intent-lens
      .intent=${typeof intent === "object" && intent !== null ? intent : null}
      .heading=${text(props["heading"]) || undefined}
      @dz-intent-confirm=${(event: CustomEvent<unknown>) => {
        this.write("confirmed", event.detail);
        this.fire("onConfirm");
      }}
    ></dz-intent-lens>`;
  }
}
