import { NextRequest } from "next/server";
import { SseEvent, subscribe, formatSse } from "./sse";

export const runtime = "nodejs" as const;
export const dynamic = "force-dynamic" as const;

export type GetOptions = {
  // retry value sent to client (ms)
  retry?: number;
  // heartbeat interval (ms) to send ping comments
  heartbeatInterval?: number;
};

export function createGet(options: GetOptions = {}) {
  const { retry = 1000, heartbeatInterval = 15000 } = options;

  return async function GET(req: NextRequest) {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`retry: ${retry}\n\n`));

        const heartbeat = setInterval(() => {
          controller.enqueue(encoder.encode(`ping: ${Date.now()}\n\n`));
        }, heartbeatInterval);

        const notify = (evt: SseEvent) => controller.enqueue(encoder.encode(formatSse(evt)));
        const unsub = subscribe(notify);

        req.signal.addEventListener("abort", () => {
          clearInterval(heartbeat);
          unsub();
          controller.close();
        });
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
      }
    });
  };
}

// default GET with sane defaults for easy import
export const GET = createGet();
