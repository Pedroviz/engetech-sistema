import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { naoEncontrado } from "@/lib/tenant";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (_req, tenantId) => {
    try {
      const { id } = await params;
      const rdo = await prisma.rDO.findFirst({
        where: { id, tenantId },
        include: {
          obra: { include: { cliente: true } },
          equipe: true,
          atividades: true,
          fotos: true,
        },
      });
      if (!rdo) return naoEncontrado("RDO não encontrado");
      return NextResponse.json(rdo);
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
      const existe = await prisma.rDO.findFirst({ where: { id, tenantId }, select: { id: true } });
      if (!existe) return naoEncontrado("RDO não encontrado");

      await prisma.rDOEquipe.deleteMany({ where: { rdoId: id } });
      await prisma.rDOAtividade.deleteMany({ where: { rdoId: id } });
      await prisma.rDOFoto.deleteMany({ where: { rdoId: id } });
      await prisma.rDO.delete({ where: { id } });
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
