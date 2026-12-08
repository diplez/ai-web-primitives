// © 2026 diplez. All rights reserved.
import { isObservableLike, readEvents } from "./event-source.js";

const collect = async (source: Parameters<typeof readEvents>[0]): Promise<unknown[]> => {
  const events: unknown[] = [];
  for await (const event of readEvents(source)) events.push(event);
  return events;
};

/** Un stream que entrega el texto en trozos arbitrarios (como llega por la red). */
function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

describe("readEvents", () => {
  it("lee Server-Sent Events aunque los trozos corten líneas y eventos", async () => {
    const events = await collect(
      streamOf([
        'data: {"type":"RUN_ST',
        'ARTED"}\n\nevent: x\ndata: {"type":"TEXT_MESSAGE_CONTENT",',
        '"delta":"hi"}\r\n\r\n: comment\n\ndata: [DONE]\n\n',
        'data: {"type":"RUN_FINISHED"}',
      ]),
    );
    expect(events).toEqual([
      { type: "RUN_STARTED" },
      { type: "TEXT_MESSAGE_CONTENT", delta: "hi" },
      { type: "RUN_FINISHED" },
    ]);
  });

  it("acepta una Response de fetch", async () => {
    const response = new Response(streamOf(['data: {"type":"RUN_STARTED"}\n\n']));
    expect(await collect(response)).toEqual([{ type: "RUN_STARTED" }]);
  });

  it("falla con un mensaje claro si la respuesta no tiene cuerpo", async () => {
    await expect(collect({ body: null })).rejects.toThrow("no body");
  });

  it("recorre listas e iterables asíncronos, interpretando textos JSON", async () => {
    async function* source() {
      yield { type: "RUN_STARTED" };
      yield '{"type":"RUN_FINISHED"}';
      yield "not json";
    }
    expect(await collect(source())).toEqual([{ type: "RUN_STARTED" }, { type: "RUN_FINISHED" }]);
    expect(await collect([{ type: "A" }])).toEqual([{ type: "A" }]);
  });

  it("reconoce un Observable", () => {
    expect(isObservableLike({ subscribe: () => {} })).toBe(true);
    expect(isObservableLike([])).toBe(false);
  });
});
