import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { naoEncontrado } from "@/lib/tenant";
import { calcularRealizado } from "@/lib/financeiro/realizado";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(request, async (_req, tenantId) => {
    try {
      const { id } = await context.params;

      // A obra só é carregada se pertencer ao tenant do token
      const obra = await prisma.obra.findFirst({
        where: { id, tenantId },
        include: {
          cliente: true,
          materiais: true,
          gastos: true,
          pagamentos: true,
          lancamentos: true,
        },
      });

      if (!obra) return naoEncontrado("Obra não encontrada.");

      // Realizado: mesma regra usada na lista de obras e no dashboard
      const real = calcularRealizado({
        materiais: obra.materiais,
        pagamentos: obra.pagamentos,
        gastos: obra.gastos,
        lancamentos: obra.lancamentos,
      });
      const receitaContrato = obra.contrato || 0;
      const resultadoBruto = receitaContrato - real.total;
      const margemReal =
        receitaContrato > 0 && real.total > 0
          ? Number(((resultadoBruto / receitaContrato) * 100).toFixed(1))
          : null;

      const orcamentoTotalPrevisto = obra.orcamentoMat + obra.orcamentoMO;

      return NextResponse.json({
        obra: {
          id: obra.id,
          centroCusto: obra.centroCusto,
          cliente: obra.cliente?.nome,
          status: obra.status,
        },
        dre: {
          receitaContrato,
          orcamento: {
            material: obra.orcamentoMat,
            maoDeObra: obra.orcamentoMO,
            total: orcamentoTotalPrevisto,
          },
          realizado: {
            material: real.material,
            maoDeObra: real.maoDeObra,
            esporadicos: real.esporadicos,
            total: real.total,
          },
          resultado: {
            lucroBruto: resultadoBruto,
            margemPercentual: margemReal,
          },
          detalhes: {
            materiais: obra.materiais,
            gastos: obra.gastos,
            pagamentos: obra.pagamentos,
            lancamentos: obra.lancamentos,
          },
        },
      });
    } catch (error) {
      console.error("Erro ao calcular DRE da obra:", error);
      return NextResponse.json(
        { error: "Erro interno ao calcular DRE." },
        { status: 500 },
      );
    }
  });
}
