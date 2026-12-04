// lib/tenant.ts
// Regra do isolamento: o tenantId vem sempre do token (withAuth), nunca do body ou da URL.
// Estes helpers checam que um id informado pelo cliente pertence ao tenant antes de usá-lo.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 404 (e não 403) para não revelar se o id existe em outro tenant
export const naoEncontrado = (mensagem = "Não encontrado") =>
  NextResponse.json({ error: mensagem }, { status: 404 });

export async function obraDoTenant(id: unknown, tenantId: string): Promise<boolean> {
  if (typeof id !== "string" || !id) return false;
  const obra = await prisma.obra.findFirst({ where: { id, tenantId }, select: { id: true } });
  return obra !== null;
}

export async function clienteDoTenant(id: unknown, tenantId: string): Promise<boolean> {
  if (typeof id !== "string" || !id) return false;
  const cliente = await prisma.cliente.findFirst({ where: { id, tenantId }, select: { id: true } });
  return cliente !== null;
}

export async function diaristaDoTenant(id: unknown, tenantId: string): Promise<boolean> {
  if (typeof id !== "string" || !id) return false;
  const diarista = await prisma.diarista.findFirst({ where: { id, tenantId }, select: { id: true } });
  return diarista !== null;
}

export async function fornecedorDoTenant(id: unknown, tenantId: string): Promise<boolean> {
  if (typeof id !== "string" || !id) return false;
  const f = await prisma.fornecedor.findFirst({ where: { id, tenantId }, select: { id: true } });
  return f !== null;
}

// Etapa não tem tenantId próprio: pertence ao tenant pela obra
export async function etapaDoTenant(id: unknown, tenantId: string): Promise<boolean> {
  if (typeof id !== "string" || !id) return false;
  const etapa = await prisma.etapa.findFirst({
    where: { id, obra: { tenantId } },
    select: { id: true },
  });
  return etapa !== null;
}
