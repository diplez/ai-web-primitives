// © 2026 diplez. All rights reserved.
import { ENGLISH_BRIDGE_LABELS } from "../../infrastructure/i18n/labels.js";
import type { AgUiEvent } from "./events.js";
import { AgUiTranslator, type UiCommand } from "./translate.js";

const run = (events: AgUiEvent[]): UiCommand[] => {
  const translator = new AgUiTranslator(ENGLISH_BRIDGE_LABELS);
  return events.flatMap((event) => translator.translate(event));
};
const pick = (commands: UiCommand[], target: UiCommand["target"]) =>
  commands.filter((command) => command.target === target);

describe("AgUiTranslator", () => {
  it("reconoce solo los tipos que traduce", () => {
    const translator = new AgUiTranslator(ENGLISH_BRIDGE_LABELS);
    expect(
      translator.handles({ type: "TOOL_CALL_START", toolCallId: "1", toolCallName: "x" }),
    ).toBe(true);
    expect(translator.handles({ type: "STATE_SNAPSHOT", snapshot: {} })).toBe(false);
    expect(translator.handles("nope")).toBe(false);
  });

  it("lleva la fase del orbe a lo largo de la ejecución", () => {
    const phases = pick(
      run([
        { type: "RUN_STARTED" },
        { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "search" },
        { type: "TOOL_CALL_RESULT", toolCallId: "t1", content: "{}" },
        { type: "TEXT_MESSAGE_START", messageId: "m1", role: "assistant" },
        { type: "RUN_FINISHED" },
      ]),
      "orb",
    ).map((command) => (command as { phase: string }).phase);
    expect(phases).toEqual(["analyzing", "searching", "analyzing", "generating", "done"]);
  });

  it("escribe solo la respuesta del asistente y separa dos mensajes", () => {
    const appended = pick(
      run([
        { type: "TEXT_MESSAGE_START", messageId: "u", role: "user" },
        { type: "TEXT_MESSAGE_CONTENT", messageId: "u", delta: "user text" },
        { type: "TEXT_MESSAGE_START", messageId: "a", role: "assistant" },
        { type: "TEXT_MESSAGE_CONTENT", messageId: "a", delta: "Hello" },
        { type: "TEXT_MESSAGE_END", messageId: "a" },
        { type: "TEXT_MESSAGE_START", messageId: "b", role: "assistant" },
        { type: "TEXT_MESSAGE_CONTENT", messageId: "b", delta: "Again" },
      ]),
      "markdown",
    )
      .filter((command) => "text" in command)
      .map((command) => (command as { text: string }).text);
    expect(appended).toEqual(["Hello", "\n\n", "Again"]);
  });

  it("marca streaming mientras hay mensajes abiertos", () => {
    const streaming = pick(
      run([
        { type: "TEXT_MESSAGE_START", messageId: "a", role: "assistant" },
        { type: "TEXT_MESSAGE_END", messageId: "a" },
      ]),
      "markdown",
    ).map((command) => (command as { value?: boolean }).value);
    expect(streaming).toEqual([true, false]);
  });

  it("los chunks abren, escriben y cierran mensajes", () => {
    const commands = run([
      { type: "TEXT_MESSAGE_CHUNK", messageId: "a", role: "assistant", delta: "Hi " },
      { type: "TEXT_MESSAGE_CHUNK", delta: "there" },
      { type: "RUN_FINISHED" },
    ]);
    expect(
      pick(commands, "markdown")
        .filter((command) => "text" in command)
        .map((command) => (command as { text: string }).text),
    ).toEqual(["Hi ", "there"]);
    expect(commands).toContainEqual({ target: "markdown", op: "streaming", value: false });
  });

  it("traduce el ciclo de una herramienta y resume su resultado", () => {
    const commands = run([
      { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "search_docs" },
      { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '{"q":' },
      { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '"x"}' },
      { type: "TOOL_CALL_END", toolCallId: "t1" },
      { type: "TOOL_CALL_RESULT", toolCallId: "t1", content: `{"total": 2,\n "items": []}` },
    ]);
    expect(pick(commands, "tool")).toEqual([
      { target: "tool", op: "start", key: "tool:t1", name: "search_docs" },
      { target: "tool", op: "args", key: "tool:t1", delta: '{"q":' },
      { target: "tool", op: "args", key: "tool:t1", delta: '"x"}' },
      { target: "tool", op: "run", key: "tool:t1" },
      { target: "tool", op: "result", key: "tool:t1", content: `{"total": 2,\n "items": []}` },
    ]);
    expect(pick(commands, "timeline")).toEqual([
      {
        target: "timeline",
        op: "add",
        key: "tool:t1",
        kind: "tool",
        title: "search_docs",
        status: "running",
      },
      {
        target: "timeline",
        op: "update",
        key: "tool:t1",
        status: "done",
        detail: '{"total": 2, "items": []}',
      },
    ]);
  });

  it("los chunks de herramienta crean la tarjeta una sola vez", () => {
    const tools = pick(
      run([
        { type: "TOOL_CALL_CHUNK", toolCallId: "t9", toolCallName: "read_file", delta: '{"p' },
        { type: "TOOL_CALL_CHUNK", delta: 'ath":"a"}' },
      ]),
      "tool",
    );
    expect(tools.map((command) => (command as { op: string }).op)).toEqual([
      "start",
      "args",
      "args",
    ]);
  });

  it("razonamiento y pasos van al panel de razonamiento", () => {
    const reasoning = pick(
      run([
        { type: "STEP_STARTED", stepName: "plan" },
        { type: "REASONING_MESSAGE_START", messageId: "r1" },
        { type: "REASONING_MESSAGE_CONTENT", messageId: "r1", delta: "Let me think" },
        { type: "REASONING_MESSAGE_END", messageId: "r1" },
        { type: "STEP_FINISHED", stepName: "plan" },
      ]),
      "reasoning",
    );
    expect(reasoning).toEqual([
      { target: "reasoning", op: "start", key: "step:plan", title: "plan" },
      { target: "reasoning", op: "start", key: "reasoning:r1", title: "Thinking" },
      { target: "reasoning", op: "detail", key: "reasoning:r1", delta: "Let me think" },
      { target: "reasoning", op: "end", key: "reasoning:r1", status: "done" },
      { target: "reasoning", op: "end", key: "step:plan", status: "done" },
    ]);
  });

  it("un chunk de razonamiento vacío cierra el mensaje", () => {
    const reasoning = pick(
      run([
        { type: "REASONING_MESSAGE_CHUNK", messageId: "r", delta: "hmm" },
        { type: "REASONING_MESSAGE_CHUNK", delta: "" },
      ]),
      "reasoning",
    ).map((command) => (command as { op: string }).op);
    expect(reasoning).toEqual(["start", "detail", "end"]);
  });

  it("al fallar cierra todo con error, falla las herramientas abiertas y lo registra", () => {
    const commands = run([
      { type: "STEP_STARTED", stepName: "plan" },
      { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "deploy" },
      { type: "RUN_ERROR", message: "Rate limit", timestamp: 1000 },
    ]);
    expect(commands).toContainEqual({
      target: "reasoning",
      op: "end",
      key: "step:plan",
      status: "error",
    });
    expect(commands).toContainEqual({
      target: "tool",
      op: "fail",
      key: "tool:t1",
      message: "Rate limit",
    });
    expect(commands).toContainEqual(
      expect.objectContaining({
        target: "timeline",
        op: "add",
        kind: "error",
        detail: "Rate limit",
        at: 1000,
      }),
    );
    expect(commands[commands.length - 1]).toEqual({ target: "orb", phase: "idle" });
  });

  it("registra subagentes en la línea de tiempo", () => {
    const timeline = pick(
      run([
        {
          type: "SUBAGENT_STARTED",
          subagentRunId: "s1",
          name: "researcher",
          description: "Finds sources",
        },
        { type: "SUBAGENT_FINISHED", subagentRunId: "s1" },
      ]),
      "timeline",
    );
    expect(timeline).toEqual([
      {
        target: "timeline",
        op: "add",
        key: "subagent:s1",
        kind: "checkpoint",
        title: "Subagent: researcher",
        detail: "Finds sources",
        status: "running",
      },
      { target: "timeline", op: "update", key: "subagent:s1", status: "done" },
    ]);
  });

  it("ignora eventos repetidos o sin contexto", () => {
    expect(
      run([
        { type: "TOOL_CALL_END", toolCallId: "nope" },
        { type: "TEXT_MESSAGE_END", messageId: "nope" },
        { type: "STEP_FINISHED", stepName: "nope" },
        { type: "TEXT_MESSAGE_CHUNK", delta: "orphan" },
      ]),
    ).toEqual([]);
  });
});
