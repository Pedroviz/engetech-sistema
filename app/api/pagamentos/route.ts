import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { diaristaDoTenant, obraDoTenant } from "@/lib/tenant";

export async function GET(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const obraId = req.nextUrl.searchParams.get("obraId");
      const pagamentos = await prisma.pagamento.findMany({
        where: { obra: { tenantId }, ...(obraId ? { obraId } : {}) },
        include: { diarista: true, obra: true },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(pagamentos);
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}

export async function POST(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const data = await req.json();
      if (
        !(await obraDoTenant(data.obraId, tenantId)) ||
        !(await diaristaDoTenant(data.diaristaId, tenantId))
      ) {
        return NextResponse.json({ error: "Obra ou diarista inválida" }, { status: 400 });
      }
      const total = Number(data.diasTrab) * Number(data.valorDia);
      const pagamento = await prisma.pagamento.create({
        data: {
          diaristaId: data.diaristaId,
          obraId: data.obraId,
          diasTrab: Number(data.diasTrab),
          valorDia: Number(data.valorDia),
          total,
          status: data.status || "pendente",
        },
        include: { diarista: true, obra: true },
      });
      return NextResponse.json(pagamento, { status: 201 });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
