import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, generateToken } from "@/lib/auth";
import { bloqueioLogin, ipDaRequisicao, limparLogin } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email e senha obrigatórios" },
        { status: 400 },
      );
    }

    // Conta tentativas por IP e por e-mail (ambos precisam estar abaixo do limite)
    const espera = await bloqueioLogin([
      `ip:${ipDaRequisicao(request)}`,
      `email:${String(email)}`,
    ]);
    if (espera) {
      return NextResponse.json(
        { error: `Muitas tentativas. Tente de novo em ${Math.ceil(espera / 60)} min.` },
        { status: 429, headers: { "Retry-After": String(espera) } },
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 401 },
      );
    }

    const isValid = await verifyPassword(password, user.password);

    if (!isValid) {
      return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    await limparLogin(String(email));
    const token = generateToken(user.id, user.email, user.role);
    const isProduction = process.env.NODE_ENV === "production";

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set({
      name: "engetech-token",
      value: token,
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    );
  }
}
