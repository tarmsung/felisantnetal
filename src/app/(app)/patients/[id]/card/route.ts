import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { generatePatientCardPdf } from "@/lib/services/pdfService";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  const { id } = await params;

  try {
    const buffer = await generatePatientCardPdf(id, user.full_name);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="anc-card.pdf"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate the ANC card." },
      { status: 404 },
    );
  }
}
