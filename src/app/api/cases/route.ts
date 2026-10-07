import { investigate } from "@/lib/engine";
import { listCases, saveCase } from "@/lib/store";
import { checkOrigin, failure, readBody } from "@/lib/http";
import { createInputSchema } from "@/lib/domain";
export const runtime = "nodejs";
export async function GET() { try { return Response.json(await listCases()); } catch (error) { return failure(error); } }
export async function POST(request: Request) {
  try {
    checkOrigin(request); const input = createInputSchema.parse(await readBody(request));
    const encoder = new TextEncoder();
    let cancelled = false;
    const stream = new ReadableStream({ cancel() { cancelled = true; }, async start(controller) {
      const send = (data: unknown) => { if (!cancelled) controller.enqueue(encoder.encode(JSON.stringify(data) + "\n")); };
      try { const record = await investigate(input, (event) => send({ type: "event", event })); await saveCase(record); send({ type: "result", record }); }
      catch (error) { send({ type: "error", error: error instanceof Error && !error.message.includes("fetch failed") ? error.message : "Investigation failed. Check RPC configuration." }); }
      finally { if (!cancelled) controller.close(); }
    }});
    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
  } catch (error) { return failure(error); }
}
