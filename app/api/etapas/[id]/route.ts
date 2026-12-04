import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { etapaDoTenant, naoEncontrado } from "@/lib/tenant";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const data = await req.json();
      if (!(await etapaDoTenant(id, tenantId))) return naoEncontrado("Etapa não encontrada");

      const etapa = await prisma.etapa.update({
        where: { id },
        data: {
          status: data.status,
          percentual: Number(data.percentual),
          inicioReal: data.inicioReal ? new Date(data.inicioReal) : null,
          fimReal: data.fimReal ? new Date(data.fimReal) : null,
        },
        include: { subtarefas: true },
      });
      return NextResponse.json(etapa);
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (_req, tenantId) => {
    try {
      const { id } = await params;
      if (!(await etapaDoTenant(id, tenantId))) return naoEncontrado("Etapa não encontrada");

      await prisma.subtarefa.deleteMany({ where: { etapaId: id } });
      await prisma.etapa.delete({ where: { id } });
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
