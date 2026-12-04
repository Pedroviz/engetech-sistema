import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { clienteSchema } from "@/lib/schemas";
import { naoEncontrado } from "@/lib/tenant";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (req, tenantId) => {
    try {
      const { id } = await params;
      const body = await req.json();

      // .partial() + zod removem campos desconhecidos (ex.: tenantId), evitando mass assignment
      const result = clienteSchema.partial().safeParse(body);
      if (!result.success) {
        return NextResponse.json(
          { error: "Dados inválidos", detalhes: result.error.issues },
          { status: 400 },
        );
      }

      const { count } = await prisma.cliente.updateMany({
        where: { id, tenantId },
        data: result.data,
      });
      if (count === 0) return naoEncontrado("Cliente não encontrado");

      const cliente = await prisma.cliente.findFirst({ where: { id, tenantId } });
      return NextResponse.json(cliente);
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
      const { count } = await prisma.cliente.deleteMany({ where: { id, tenantId } });
      if (count === 0) return naoEncontrado("Cliente não encontrado");
      return NextResponse.json({ success: true });
    } catch {
      return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
  });
}
