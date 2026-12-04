import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Sem fallback: um segredo padrão no código permite forjar tokens de qualquer usuário.
function segredo(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET não configurado");
  return s;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(
  userId: string,
  email: string,
  role: string,
): string {
  return jwt.sign({ userId, email, role }, segredo(), { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  const chave = segredo();
  try {
    return jwt.verify(token, chave) as {
      userId: string;
      email: string;
      role: string;
    };
  } catch {
    return null;
  }
}
