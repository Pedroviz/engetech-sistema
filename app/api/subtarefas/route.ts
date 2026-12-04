import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { etapaDoTenant } from "@/lib/tenant";

export async function POST(request: NextRequest) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const data = await req.json();
      if (!(await etapaDoTenant(data.etapaId, tenantId))) {
        return NextResponse.json({ error: "Etapa inválida" }, { status: 400 });
      }
      const subtarefa = await prisma.subtarefa.create({
        data: {
          etapaId: data.etapaId,
          nome: data.nome,
          status: data.status || "pendente",
          percentual: Number(data.percentual || 0),
          motivo: data.motivo || null,
        },
      });
      return NextResponse.json(subtarefa, { status: 201 });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
