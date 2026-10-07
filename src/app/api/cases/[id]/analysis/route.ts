import { getCase, saveAnalysis } from "@/lib/store";
import { checkOrigin, failure } from "@/lib/http";
import { analyzeWithModel } from "@/lib/model";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try { checkOrigin(request); const record = await getCase((await context.params).id); const analysis = await analyzeWithModel(record); await saveAnalysis(record.id, analysis); return Response.json(analysis); } catch (error) { return failure(error); }
}
