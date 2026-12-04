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
      const { count } = await prisma.obra.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Não encontrada");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
