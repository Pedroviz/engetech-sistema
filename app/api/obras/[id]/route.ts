import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { clienteDoTenant, naoEncontrado } from "@/lib/tenant";
import { STATUS_OBRA } from "@/lib/dashboard/status";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (_req, tenantId) => {
    try {
      const { id } = await params;
      const obra = await prisma.obra.findFirst({
        where: { id, tenantId },
        include: { cliente: true },
      });
      if (!obra) return naoEncontrado("Não encontrada");
      return NextResponse.json(obra);
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const data = await req.json();

      if (data.status !== undefined && !STATUS_OBRA.includes(data.status)) {
        return NextResponse.json({ error: "Status inválido" }, { status: 400 });
      }
      if (data.clienteId && !(await clienteDoTenant(data.clienteId, tenantId))) {
        return NextResponse.json({ error: "Cliente inválido" }, { status: 400 });
      }

      const { count } = await prisma.obra.updateMany({
        where: { id, tenantId },
        data: {
          status: data.status,
          tipo: data.tipo,
          previsaoFim: data.previsaoFim ? new Date(data.previsaoFim) : undefined,
          contrato: data.contrato ? Number(data.contrato) : undefined,
          orcamentoMat: data.orcamentoMat ? Number(data.orcamentoMat) : undefined,
          orcamentoMO: data.orcamentoMO ? Number(data.orcamentoMO) : undefined,
          gastoMat: data.gastoMat !== undefined ? Number(data.gastoMat) : undefined,
          gastoMO: data.gastoMO !== undefined ? Number(data.gastoMO) : undefined,
          gastoEsporadico:
            data.gastoEsporadico !== undefined ? Number(data.gastoEsporadico) : undefined,
          clienteId: data.clienteId || undefined,
          ...(data.arquivada !== undefined
            ? { arquivadaEm: data.arquivada ? new Date() : null }
            : {}),
          inicio: data.inicio ? new Date(data.inicio) : undefined,
        },
      });
      if (count === 0) return naoEncontrado("Não encontrada");

      const obra = await prisma.obra.findFirst({
        where: { id, tenantId },
        include: { cliente: true },
      });
      return NextResponse.json(obra);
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

      const obra = await prisma.obra.findFirst({ where: { id, tenantId }, select: { id: true } });
      if (!obra) return naoEncontrado("Não encontrada");

      // Tudo que pertence à obra sai junto, numa única transação.
      // Assim nenhum lançamento, gasto ou pagamento órfão continua somando nos relatórios.
      await prisma.$transaction([
        // Filhos de RDO primeiro
        prisma.rDOEquipe.deleteMany({ where: { rdo: { obraId: id } } }),
        prisma.rDOAtividade.deleteMany({ where: { rdo: { obraId: id } } }),
        prisma.rDOFoto.deleteMany({ where: { rdo: { obraId: id } } }),
        prisma.rDO.deleteMany({ where: { obraId: id } }),
        // Financeiro e custos
        prisma.pagamento.deleteMany({ where: { obraId: id } }),
        prisma.diarista.deleteMany({ where: { obraId: id } }),
        prisma.material.deleteMany({ where: { obraId: id } }),
        prisma.gastoEsporadico.deleteMany({ where: { obraId: id } }),
        prisma.lancamento.deleteMany({ where: { obraId: id } }),
        // Cronograma e ocorrências
        prisma.subtarefa.deleteMany({ where: { etapa: { obraId: id } } }),
        prisma.etapa.deleteMany({ where: { obraId: id } }),
        prisma.ocorrencia.deleteMany({ where: { obraId: id } }),
        // Orçamento de origem volta a ser uma proposta enviada, sem obra vinculada
        prisma.orcamento.updateMany({
          where: { obraId: id, tenantId },
          data: { obraId: null, status: "enviado" },
        }),
        prisma.obra.delete({ where: { id } }),
      ]);

      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("Erro ao excluir obra:", error);
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
