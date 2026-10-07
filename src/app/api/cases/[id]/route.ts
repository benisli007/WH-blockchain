import { getCase } from "@/lib/store";
import { failure } from "@/lib/http";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) { try { return Response.json(await getCase((await context.params).id)); } catch (error) { return failure(error); } }
