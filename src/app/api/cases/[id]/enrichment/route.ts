import { getCase, saveEnrichment } from "@/lib/store";
import { checkOrigin, failure } from "@/lib/http";
import { enrichCase, verifyEnrichment } from "@/lib/enrichment";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try { checkOrigin(request); const record = await getCase((await context.params).id); const evidence = await enrichCase(record); const verification = verifyEnrichment(record, evidence); await saveEnrichment(record.id, { evidence, verification }); return Response.json({ evidence, verification }); } catch (error) { return failure(error); }
}
