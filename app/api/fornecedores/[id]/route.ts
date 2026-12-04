import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { fornecedorSchema } from "@/lib/schemas";
import { naoEncontrado } from "@/lib/tenant";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const body = await req.json();
      const result = fornecedorSchema.partial().safeParse({
        ...body,
        pedidoMinimo: body.pedidoMinimo !== undefined ? Number(body.pedidoMinimo || 0) : undefined,
      });
      if (!result.success) {
        return NextResponse.json(
          { error: "Dados inválidos", detalhes: result.error.issues },
          { status: 400 },
        );
      }

      const { count } = await prisma.fornecedor.updateMany({
        where: { id, tenantId },
        data: result.data,
      });
      if (count === 0) return naoEncontrado("Fornecedor não encontrado");

      const fornecedor = await prisma.fornecedor.findFirst({ where: { id, tenantId } });
      return NextResponse.json(fornecedor);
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
      const { count } = await prisma.fornecedor.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Fornecedor não encontrado");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
