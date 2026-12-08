// © 2026 diplez. All rights reserved.
import {
  ActionSchema,
  DynamicBooleanSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  DynamicValueSchema,
  spec,
} from "@a2ui/web_core/v1_0";
import { z } from "zod";

// Definiciones A2UI de los componentes de diplez: nombre en el catálogo y propiedades. Las
// descripciones están en inglés a propósito: son las instrucciones que lee el agente para saber
// cuándo y cómo usar cada componente.

export const THINKING_ORB_API = {
  name: "ThinkingOrb",
  schema: spec(
    z
      .object({
        phase: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|What the agent is doing: 'idle', 'analyzing', 'searching', 'generating' or 'done'. The orb animates each phase differently.",
        ),
        variant: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Visual design: 'sphere', 'nebula', 'atom', 'wave', 'crystal', 'lava', 'gyro', 'swarm', 'pixel', 'halo', 'corona' or 'enso'.",
        ).optional(),
        showLabel: DynamicBooleanSchema.describe(
          "REF:#/$defs/DynamicBoolean|Show the phase as text next to the orb.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const MARKDOWN_API = {
  name: "Markdown",
  schema: spec(
    z
      .object({
        text: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Markdown text: headings, lists, tables, code blocks and links. Raw HTML is shown as text, never executed.",
        ),
        streaming: DynamicBooleanSchema.describe(
          "REF:#/$defs/DynamicBoolean|True while the text is still arriving: shows a cursor and tolerates unfinished markdown.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const REASONING_API = {
  name: "Reasoning",
  schema: spec(
    z
      .object({
        steps: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|Steps of the agent's work: strings, or objects { title, status: 'pending'|'running'|'done'|'error', detail }.",
        ),
        heading: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Fixed heading. Without it the panel says 'Thinking…' or 'Thought for N s'.",
        ).optional(),
        open: DynamicBooleanSchema.describe(
          "REF:#/$defs/DynamicBoolean|Expanded panel.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const TOOL_CALL_API = {
  name: "ToolCall",
  schema: spec(
    z
      .object({
        name: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Name of the tool, e.g. 'search_docs'.",
        ),
        status: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|'pending' (writing arguments), 'running', 'success' or 'error'.",
        ).optional(),
        args: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|Input of the tool: an object, or JSON text (it may be incomplete while streaming).",
        ).optional(),
        result: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|Output of the tool: an object or text.",
        ).optional(),
        error: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Error message when status is 'error'.",
        ).optional(),
        duration: DynamicNumberSchema.describe(
          "REF:#/$defs/DynamicNumber|Known duration in milliseconds.",
        ).optional(),
        open: DynamicBooleanSchema.describe(
          "REF:#/$defs/DynamicBoolean|Show input and output expanded.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const AGENT_TIMELINE_API = {
  name: "AgentTimeline",
  schema: spec(
    z
      .object({
        events: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|Everything the agent did, in order: objects { title, kind: 'message'|'tool'|'decision'|'file'|'error'|'checkpoint', detail, status: 'running'|'done'|'error', at (ms) }.",
        ),
        forkable: DynamicBooleanSchema.describe(
          "REF:#/$defs/DynamicBoolean|Let the user pick a step and ask to retry from there (fires onFork).",
        ).optional(),
        forkStep: DynamicNumberSchema.describe(
          "REF:#/$defs/DynamicNumber|Bind to a data model path: receives the index of the step the user wants to retry from, before onFork fires.",
        ).optional(),
        onFork: ActionSchema.describe(
          "REF:#/$defs/Action|Action sent when the user asks to retry from a step. Read the step from the path bound to forkStep.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const APPROVAL_API = {
  name: "Approval",
  schema: spec(
    z
      .object({
        heading: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|What the agent wants to do, e.g. 'Send the email to 120 customers'.",
        ),
        body: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Explanation for the user.",
        ).optional(),
        details: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Technical detail shown in monospace, e.g. the exact command.",
        ).optional(),
        tone: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Risk level: 'neutral', 'warning' or 'danger'.",
        ).optional(),
        timeout: DynamicNumberSchema.describe(
          "REF:#/$defs/DynamicNumber|Seconds before it decides on its own (denies by default). Omit for no countdown.",
        ).optional(),
        decision: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Bind to a data model path: receives 'approved' or 'denied' before onDecide fires.",
        ).optional(),
        onDecide: ActionSchema.describe(
          "REF:#/$defs/Action|Action sent when the user approves or denies (or the countdown ends). Read the choice from the path bound to decision.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const CITATION_API = {
  name: "Citation",
  schema: spec(
    z
      .object({
        index: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Number shown in the pill, e.g. '1'.",
        ),
        source: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Title of the source.",
        ).optional(),
        href: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Link to the source (http or https).",
        ).optional(),
        snippet: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Short excerpt that supports the claim.",
        ).optional(),
        confidence: DynamicNumberSchema.describe(
          "REF:#/$defs/DynamicNumber|How well the source matches, from 0 to 1.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};

export const INTENT_LENS_API = {
  name: "IntentLens",
  schema: spec(
    z
      .object({
        intent: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|How you understood the request, before acting: { goal, constraints: [text], assumptions: [{ text, options: [text], confidence: 0..1 }] }. List every decision the user did not state as an assumption.",
        ),
        heading: DynamicStringSchema.describe(
          "REF:#/$defs/DynamicString|Title of the card.",
        ).optional(),
        confirmed: DynamicValueSchema.describe(
          "REF:#/$defs/DynamicValue|Bind to a data model path: receives { intent, changes, instruction } with the user's corrections before onConfirm fires.",
        ).optional(),
        onConfirm: ActionSchema.describe(
          "REF:#/$defs/Action|Action sent when the user confirms. Continue with the interpretation and instruction found at the path bound to confirmed.",
        ).optional(),
      })
      .strict(),
    { mixins: [] },
  ),
};
