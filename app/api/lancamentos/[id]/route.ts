import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { naoEncontrado } from "@/lib/tenant";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (_req, tenantId) => {
    try {
      const { id } = await params;
      const { count } = await prisma.lancamento.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Lançamento não encontrado");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
