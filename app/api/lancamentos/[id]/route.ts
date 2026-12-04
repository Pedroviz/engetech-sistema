import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { lancamentoSchema } from "@/lib/schemas";
import { naoEncontrado, obraDoTenant } from "@/lib/tenant";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const body = await req.json();
      const result = lancamentoSchema.safeParse({
        ...body,
        valor: Number(body.valor),
      });
      if (!result.success) {
        return NextResponse.json(
          { error: "Dados inválidos", detalhes: result.error.issues },
          { status: 400 },
        );
      }
      if (!(await obraDoTenant(result.data.obraId, tenantId))) {
        return NextResponse.json({ error: "Obra inválida" }, { status: 400 });
      }

      const { data: dataTexto, ...campos } = result.data;
      const { count } = await prisma.lancamento.updateMany({
        where: { id, tenantId },
        data: {
          ...campos,
          // Sem data no body, mantém a data original do lançamento
          ...(dataTexto ? { data: new Date(dataTexto) } : {}),
        },
      });
      if (count === 0) return naoEncontrado("Lançamento não encontrado");

      const lancamento = await prisma.lancamento.findFirst({
        where: { id, tenantId },
        include: { obra: true },
      });
      return NextResponse.json(lancamento);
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
      const { count } = await prisma.lancamento.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Lançamento não encontrado");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
