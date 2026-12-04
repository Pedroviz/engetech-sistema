import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { etapaDoTenant, obraDoTenant } from "@/lib/tenant";

export async function GET(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const obraId = req.nextUrl.searchParams.get("obraId");
      const ocorrencias = await prisma.ocorrencia.findMany({
        where: { obra: { tenantId }, ...(obraId ? { obraId } : {}) },
        include: { obra: true },
        orderBy: { data: "desc" },
      });
      return NextResponse.json(ocorrencias);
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
      if (data.etapaId && !(await etapaDoTenant(data.etapaId, tenantId))) {
        return NextResponse.json({ error: "Etapa inválida" }, { status: 400 });
      }
      const ocorrencia = await prisma.ocorrencia.create({
        data: {
          obraId: data.obraId,
          etapaId: data.etapaId || null,
          causa: data.causa,
          descricao: data.descricao,
          diasAtraso: Number(data.diasAtraso || 0),
          data: data.data ? new Date(data.data) : new Date(),
        },
        include: { obra: true },
      });
      return NextResponse.json(ocorrencia, { status: 201 });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
