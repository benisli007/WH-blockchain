import { getCase, saveVerdict } from "@/lib/store";
import { checkOrigin, failure, readBody } from "@/lib/http";
import { verify } from "@/lib/verifier";
import { fetchSnapshot } from "@/lib/rpc";
import { z } from "zod";
const inputSchema = z.object({ claimId: z.enum(["net-flow", "gross-outflow", "flash-loan"]) });
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request); const input = inputSchema.parse(await readBody(request));
    const record = await getCase((await context.params).id);
    // Live verification re-fetches receipt and canonical block; a changed snapshot
    // fails the commitment instead of silently verifying old or reorged evidence.
    const snapshot = record.mode === "live" ? await fetchSnapshot(record.query) : record.snapshot;
    const verdict = verify({ ...record, snapshot }, input.claimId);
    await saveVerdict(verdict); return Response.json(verdict);
  } catch (error) { return failure(error); }
}
