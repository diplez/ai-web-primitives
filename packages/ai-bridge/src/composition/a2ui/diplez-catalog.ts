// © 2026 diplez. All rights reserved.
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import type { WebComponentImplementation } from "@a2ui/web_core/universal";
import {
  AGENT_TIMELINE_API,
  APPROVAL_API,
  CITATION_API,
  INTENT_LENS_API,
  MARKDOWN_API,
  REASONING_API,
  THINKING_ORB_API,
  TOOL_CALL_API,
} from "../../presentation/a2ui/component-apis.js";
import {
  DzA2uiAgentTimeline,
  DzA2uiApproval,
  DzA2uiCitation,
  DzA2uiIntentLens,
  DzA2uiMarkdown,
  DzA2uiReasoning,
  DzA2uiThinkingOrb,
  DzA2uiToolCall,
} from "../../presentation/a2ui/components.js";

/** Identificador del catálogo: los agentes lo envían en `createSurface.catalogId`. */
export const DIPLEZ_CATALOG_ID =
  "https://github.com/diplez/ai-web-primitives/a2ui/catalogs/ai/v1/catalog.json";

/** Instrucciones para el agente: cuándo usar cada componente. */
export const DIPLEZ_CATALOG_INSTRUCTIONS = [
  "This catalog adds AI-specific components to the A2UI basic catalog:",
  "- IntentLens: before a long task, show how you understood the request and let the user correct it.",
  "- Approval: ask for permission before an action that is risky or hard to undo.",
  "- ToolCall: show a tool you used, with its input and output.",
  "- Reasoning: show your steps while you work.",
  "- AgentTimeline: show everything you did, so the user can review it or retry from a step.",
  "- Markdown: rich text answers. Citation: cite a source inline.",
  "- ThinkingOrb: show what you are doing right now.",
  "Interactive components write the user's choice to the data model path you bind (decision, confirmed, forkStep) and then fire your action.",
].join("\n");

const implementation = (
  element: CustomElementConstructor & { tagName: string },
  api: { name: string; schema: WebComponentImplementation["schema"] },
): WebComponentImplementation => ({ ...api, tagName: element.tagName, element });

/** Los componentes de diplez como implementaciones A2UI (sin el catálogo básico). */
export const DIPLEZ_COMPONENTS: readonly WebComponentImplementation[] = [
  implementation(DzA2uiThinkingOrb, THINKING_ORB_API),
  implementation(DzA2uiMarkdown, MARKDOWN_API),
  implementation(DzA2uiReasoning, REASONING_API),
  implementation(DzA2uiToolCall, TOOL_CALL_API),
  implementation(DzA2uiAgentTimeline, AGENT_TIMELINE_API),
  implementation(DzA2uiApproval, APPROVAL_API),
  implementation(DzA2uiCitation, CITATION_API),
  implementation(DzA2uiIntentLens, INTENT_LENS_API),
];

/**
 * Catálogo A2UI con los componentes básicos (Text, Row, Column, Button…) más los de diplez.
 * Pásalo al `MessageProcessor` y los agentes podrán usarlo con `catalogId: DIPLEZ_CATALOG_ID`.
 */
export const diplezCatalog = basicCatalog.derive({
  catalogId: DIPLEZ_CATALOG_ID,
  // Por nombre se conservan los básicos; las implementaciones nuevas se agregan.
  components: [...basicCatalog.components.keys(), ...DIPLEZ_COMPONENTS],
  instructions: DIPLEZ_CATALOG_INSTRUCTIONS,
});
