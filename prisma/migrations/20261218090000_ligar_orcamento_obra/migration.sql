-- Liga o orçamento à obra criada a partir dele.
-- Ao excluir a obra, o orçamento volta a ficar sem vínculo (SET NULL).
ALTER TABLE "Orcamento" ADD COLUMN "obraId" TEXT;

CREATE UNIQUE INDEX "Orcamento_obraId_key" ON "Orcamento"("obraId");

ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra"("id") ON DELETE SET NULL ON UPDATE CASCADE;
