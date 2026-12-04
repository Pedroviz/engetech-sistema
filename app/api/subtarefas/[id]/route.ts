import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { naoEncontrado } from "@/lib/tenant";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const data = await req.json();

      // Subtarefa pertence ao tenant pela etapa → obra
      const { count } = await prisma.subtarefa.updateMany({
        where: { id, etapa: { obra: { tenantId } } },
        data: {
          status: data.status,
          percentual: Number(data.percentual),
          motivo: data.motivo || null,
        },
      });
      if (count === 0) return naoEncontrado("Subtarefa não encontrada");

      const subtarefa = await prisma.subtarefa.findUnique({ where: { id } });
      return NextResponse.json(subtarefa);
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
