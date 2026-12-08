// © 2026 diplez. All rights reserved.
// Prueba de integración con los componentes reales de diplez (desde su código fuente).
import { defineAll as defineAgentUi } from "@diplez/ai-agent-ui";
import { defineAll as defineWebPrimitives } from "@diplez/ai-web-primitives";
import { connectAgUi } from "./connect-ag-ui.js";

defineWebPrimitives();
defineAgentUi();

const EVENTS = [
  { type: "RUN_STARTED", threadId: "th", runId: "r1" },
  { type: "STEP_STARTED", stepName: "Plan" },
  { type: "REASONING_MESSAGE_START", messageId: "rs", role: "reasoning" },
  { type: "REASONING_MESSAGE_CONTENT", messageId: "rs", delta: "Need the docs." },
  { type: "REASONING_MESSAGE_END", messageId: "rs" },
  { type: "STEP_FINISHED", stepName: "Plan" },
  { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "search_docs" },
  { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '{"query": "pagi' },
  { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: 'nation"}' },
  { type: "TOOL_CALL_END", toolCallId: "t1" },
  { type: "TOOL_CALL_RESULT", messageId: "tr", toolCallId: "t1", content: '{"total":2}' },
  { type: "TEXT_MESSAGE_START", messageId: "m1", role: "assistant" },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "m1", delta: "Use **cursor** " },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "m1", delta: "pagination." },
  { type: "TEXT_MESSAGE_END", messageId: "m1" },
  { type: "STATE_SNAPSHOT", snapshot: { page: 1 } },
  { type: "RUN_FINISHED", threadId: "th", runId: "r1" },
];

async function setup() {
  document.body.innerHTML = `
    <dz-thinking-orb id="orb"></dz-thinking-orb>
    <dz-reasoning id="reasoning"></dz-reasoning>
    <div id="tools"></div>
    <dz-markdown id="answer"></dz-markdown>
    <dz-agent-timeline id="timeline"></dz-agent-timeline>`;
  const get = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
  return {
    orb: get<HTMLElement & { phase: string }>("orb"),
    reasoning: get<HTMLElement & { steps: unknown[]; updateComplete: Promise<boolean> }>(
      "reasoning",
    ),
    tools: get<HTMLElement>("tools"),
    answer: get<HTMLElement & { content: string; streaming: boolean }>("answer"),
    timeline: get<HTMLElement & { events: { title: string; status?: string }[] }>("timeline"),
  };
}

describe("connectAgUi con los componentes reales", () => {
  it("una ejecución completa llena respuesta, herramientas, razonamiento, historial y fase", async () => {
    const ui = await setup();
    const unhandled: unknown[] = [];
    const connection = connectAgUi({
      markdown: ui.answer as never,
      reasoning: ui.reasoning as never,
      timeline: ui.timeline as never,
      orb: ui.orb as never,
      toolCalls: ui.tools,
      onUnhandled: (event) => unhandled.push(event),
    });
    await connection.consume(EVENTS);

    expect(ui.answer.content).toBe("Use **cursor** pagination.");
    expect(ui.answer.streaming).toBe(false);
    expect(ui.orb.phase).toBe("done");

    const toolCards = ui.tools.querySelectorAll("dz-tool-call");
    expect(toolCards).toHaveLength(1);
    const tool = toolCards[0] as HTMLElement & {
      name: string;
      status: string;
      args: string;
      result: unknown;
    };
    expect(tool.name).toBe("search_docs");
    expect(tool.args).toBe('{"query": "pagination"}');
    expect(tool.status).toBe("success");
    expect(tool.result).toBe('{"total":2}');

    const steps = ui.reasoning.steps as { title: string; status: string; detail: string }[];
    expect(steps.map((step) => [step.title, step.status])).toEqual([
      ["Plan", "done"],
      ["Thinking", "done"],
    ]);
    expect(steps[1]!.detail).toBe("Need the docs.");

    expect(ui.timeline.events.map((event) => [event.title, event.status])).toEqual([
      ["Plan", "done"],
      ["Thinking", "done"],
      ["search_docs", "done"],
      ["Writing the answer", "done"],
    ]);
    expect(unhandled).toEqual([{ type: "STATE_SNAPSHOT", snapshot: { page: 1 } }]);
  });

  it("consume un Observable como el de HttpAgent.run()", async () => {
    const ui = await setup();
    const connection = connectAgUi({ markdown: ui.answer as never, locale: "es" });
    const observable = {
      subscribe(observer: { next: (event: unknown) => void; complete: () => void }) {
        for (const event of EVENTS) observer.next(event);
        observer.complete();
      },
    };
    await connection.consume(observable as never);
    expect(ui.answer.content).toBe("Use **cursor** pagination.");
  });

  it("avisa si la etiqueta de las herramientas no está registrada", () => {
    document.body.innerHTML = `<div id="tools"></div>`;
    const connection = connectAgUi({
      toolCalls: document.getElementById("tools"),
      toolCallTag: "not-registered-tool",
    });
    expect(() =>
      connection.handle({ type: "TOOL_CALL_START", toolCallId: "t", toolCallName: "x" }),
    ).toThrow("is not registered");
  });
});
