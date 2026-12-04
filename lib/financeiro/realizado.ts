// lib/financeiro/realizado.ts
// Fonte única do cálculo de custo realizado de uma obra.
// Usada pela API de obras, pelo DRE, pelo dashboard e pelo PDF — assim nenhuma tela diverge.
//
// Regra (opção A — soma das origens):
//  - Materiais: Material.utilizado (módulo Materiais) + saídas do financeiro com categoria "material"
//  - Mão de obra: Pagamento com status "pago" (módulo Diaristas) + saídas com categoria "mao_obra"
//  - Esporádicos: GastoEsporadico + saídas com categoria "esporadico" ou "outro"
// Atenção: o mesmo gasto lançado nos dois lugares conta duas vezes.

export type Realizado = {
  material: number;
  maoDeObra: number;
  esporadicos: number;
  total: number;
};

export type DadosCusto = {
  materiais: { utilizado: number }[];
  pagamentos: { total: number; status: string }[];
  gastos: { valor: number }[];
  lancamentos: { tipo: string; categoria: string; valor: number }[];
};

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function calcularRealizado(d: DadosCusto): Realizado {
  // Só saídas de custo: entradas (recebimentos) não entram aqui
  const saidas = d.lancamentos.filter((l) => l.tipo === "saida" || l.tipo === "despesa");

  const material =
    soma(d.materiais.map((m) => m.utilizado)) +
    soma(saidas.filter((l) => l.categoria === "material").map((l) => l.valor));

  const maoDeObra =
    soma(d.pagamentos.filter((p) => p.status === "pago").map((p) => p.total)) +
    soma(saidas.filter((l) => l.categoria === "mao_obra").map((l) => l.valor));

  const esporadicos =
    soma(d.gastos.map((g) => g.valor)) +
    soma(
      saidas
        .filter((l) => l.categoria === "esporadico" || l.categoria === "outro")
        .map((l) => l.valor),
    );

  return { material, maoDeObra, esporadicos, total: material + maoDeObra + esporadicos };
}

// Margem só faz sentido com custo lançado. Sem custo, devolve null (não 100%).
export function resumoMargem(contrato: number, orcado: number, realizado: number) {
  return {
    resultado: contrato - realizado,
    margemRealizada: contrato > 0 && realizado > 0 ? ((contrato - realizado) / contrato) * 100 : null,
    margemPrevista: contrato > 0 ? ((contrato - orcado) / contrato) * 100 : null,
  };
}
