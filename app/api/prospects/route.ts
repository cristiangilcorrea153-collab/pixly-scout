import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteProspect, listProspects, saveProspect } from "@/lib/scout-store";

const denied = () => NextResponse.json({ error: "No autorizado" }, { status: 401 });

export async function GET() {
  if (!await isAuthenticated()) return denied();
  try { return NextResponse.json({ prospects: await listProspects() }); }
  catch { return NextResponse.json({ error: "No fue posible leer los prospectos guardados." }, { status: 502 }); }
}

export async function POST(request: Request) {
  if (!await isAuthenticated()) return denied();
  const { prospect, activity } = await request.json() as { prospect?: Record<string, unknown> & { placeId?: string }; activity?: { at: string; type: string; detail: string } };
  if (!prospect?.placeId) return NextResponse.json({ error: "Prospecto inválido" }, { status: 400 });
  try { return NextResponse.json({ prospect: await saveProspect(prospect as Record<string, unknown> & { placeId: string }, activity) }); }
  catch { return NextResponse.json({ error: "No fue posible guardar el prospecto." }, { status: 502 }); }
}

export async function DELETE(request: Request) {
  if (!await isAuthenticated()) return denied();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID obligatorio" }, { status: 400 });
  try { await deleteProspect(id); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "No fue posible eliminar el prospecto." }, { status: 502 }); }
}
