import { getVerdict } from "@/lib/store";
import { canonical } from "@/lib/ethereum";
import { failure } from "@/lib/http";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { const verdict = await getVerdict((await context.params).id); return new Response(canonical(verdict.proof), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }); } catch (error) { return failure(error); }
}
