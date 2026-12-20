-- Alinha o histórico de migrations com o schema.prisma.
-- Estas colunas/índices existiam no schema mas nunca tinham migration.
-- IF NOT EXISTS torna seguro rodar em bancos que já têm (ex.: produção).

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "empresa" TEXT;

ALTER TABLE "Obra" ADD COLUMN IF NOT EXISTS "portalToken" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "Obra_portalToken_key" ON "Obra"("portalToken");
