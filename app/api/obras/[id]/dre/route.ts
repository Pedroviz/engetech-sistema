import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/authMiddleware";
import { naoEncontrado } from "@/lib/tenant";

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

      // 1. Custos de Materiais (somatório do valor utilizado)
      const totalMateriaisReal = obra.materiais.reduce(
        (acc, m) => acc + (m.utilizado || 0),
        0,
      );

      // 2. Gastos Esporádicos (alimentação, insumos de campo, imprevistos)
      const totalGastosEsporadicos = obra.gastos.reduce(
        (acc, g) => acc + (g.valor || 0),
        0,
      );

      // 3. Pagamentos a Diaristas (apenas os efetivamente quitados/pagos)
      const totalDiaristas = obra.pagamentos.reduce(
        (acc, p) => acc + (p.status === "pago" ? p.total : 0),
        0,
      );

      // 4. Lançamentos Financeiros (despesas e saídas gerais vinculadas na aba Financeiro)
      const totalLancamentosSaida = obra.lancamentos.reduce(
        (acc, l) => acc + (l.tipo === "saida" || l.tipo === "despesa" ? l.valor : 0),
        0,
      );

      // Consolidando Mão de Obra e Materiais globais
      const totalMOReal = obra.gastoMO + totalDiaristas;
      const totalMateriaisGeral = obra.gastoMat + totalMateriaisReal;

      // Custo Total Real somando todas as frentes possíveis
      const custoTotalReal =
        totalMateriaisGeral +
        totalMOReal +
        totalGastosEsporadicos +
        totalLancamentosSaida;

      const receitaContrato = obra.contrato || 0;
      const resultadoBruto = receitaContrato - custoTotalReal;
      const margemReal =
        receitaContrato > 0
          ? Number(((resultadoBruto / receitaContrato) * 100).toFixed(1))
          : 0;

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
            material: totalMateriaisGeral,
            maoDeObra: totalMOReal,
            esporadicos: totalGastosEsporadicos,
            financeiroGeral: totalLancamentosSaida,
            total: custoTotalReal,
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
