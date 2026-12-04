import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { obraDoTenant } from "@/lib/tenant";

export async function GET(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const obraId = req.nextUrl.searchParams.get("obraId");
      const etapas = await prisma.etapa.findMany({
        where: { obra: { tenantId }, ...(obraId ? { obraId } : {}) },
        include: { subtarefas: true, obra: true },
        orderBy: { ordem: "asc" },
      });
      return NextResponse.json(etapas);
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}

export async function POST(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const data = await req.json();
      if (!(await obraDoTenant(data.obraId, tenantId))) {
        return NextResponse.json({ error: "Obra inválida" }, { status: 400 });
      }
      const etapa = await prisma.etapa.create({
        data: {
          obraId: data.obraId,
          nome: data.nome,
          ordem: Number(data.ordem || 0),
          status: data.status || "pendente",
          percentual: Number(data.percentual || 0),
          inicioPlano: new Date(data.inicioPlano),
          fimPlano: new Date(data.fimPlano),
          inicioReal: data.inicioReal ? new Date(data.inicioReal) : null,
          fimReal: data.fimReal ? new Date(data.fimReal) : null,
        },
        include: { subtarefas: true },
      });
      return NextResponse.json(etapa, { status: 201 });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
