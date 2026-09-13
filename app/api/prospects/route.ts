import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    prospects: [],
    notice: "Los prospectos se guardan de forma privada en este navegador.",
  });
}
