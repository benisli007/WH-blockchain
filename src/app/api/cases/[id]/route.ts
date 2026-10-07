import { deleteCase, getCase } from "@/lib/store";
import { checkOrigin, failure } from "@/lib/http";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) { try { return Response.json(await getCase((await context.params).id)); } catch (error) { return failure(error); } }
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try { checkOrigin(request); await deleteCase((await context.params).id); return Response.json({ deleted: true }); } catch (error) { return failure(error); }
}
