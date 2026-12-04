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

      const { count } = await prisma.orcamento.updateMany({
        where: { id, tenantId },
        data: {
          status: data.status,
          observacoes: data.observacoes,
          linkArquivo: data.linkArquivo,
          valor: data.valor ? Number(data.valor) : undefined,
        },
      });
      if (count === 0) return naoEncontrado("Orçamento não encontrado");

      const orcamento = await prisma.orcamento.findFirst({
        where: { id, tenantId },
        include: { cliente: true },
      });
      return NextResponse.json(orcamento);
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
      const { count } = await prisma.orcamento.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Orçamento não encontrado");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
