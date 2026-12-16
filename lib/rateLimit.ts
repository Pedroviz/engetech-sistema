// lib/rateLimit.ts
// Limite de tentativas por IP e por e-mail, usando Upstash Redis.
// Se as variáveis UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN não existirem,
// o limite fica desligado e avisa no log (para não derrubar o login em dev).
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextRequest } from "next/server";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

if (!redis) {
  console.warn("[rateLimit] Upstash não configurado: limite de login desligado.");
}

// 5 tentativas a cada 15 minutos
const login = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "15 m"),
      prefix: "rl:login",
    })
  : null;

// 3 cadastros por IP a cada hora, para dificultar criação em massa de contas
const cadastro = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "1 h"),
      prefix: "rl:cadastro",
    })
  : null;

export async function bloqueioCadastro(ip: string): Promise<number | null> {
  if (!cadastro) return null;
  const r = await cadastro.limit(ip);
  if (!r.success) return Math.max(1, Math.ceil((r.reset - Date.now()) / 1000));
  return null;
}

export function ipDaRequisicao(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "desconhecido"
  );
}

// Retorna null se pode seguir; ou os segundos até liberar.
export async function bloqueioLogin(
  chaves: string[],
): Promise<number | null> {
  if (!login) return null;
  for (const chave of chaves) {
    const r = await login.limit(chave.toLowerCase());
    if (!r.success) {
      return Math.max(1, Math.ceil((r.reset - Date.now()) / 1000));
    }
  }
  return null;
}

// Zera o contador do e-mail depois de um login certo.
// Usa a mesma chave que bloqueioLogin, para não depender do nome interno do Redis.
export async function limparLogin(email: string): Promise<void> {
  if (!login) return;
  await login.resetUsedTokens(`email:${email}`.toLowerCase());
}
