import jwt from 'jsonwebtoken';

export interface TokenPayload {
  usuarioId: string;
  email: string;
  esAdmin: boolean;
}

export function generarToken(payload: TokenPayload): string {
  return jwt.sign(payload, process.env.JWT_SECRET || 'secret', {
    expiresIn: '7d',
  });
}

export function verificarToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'secret') as TokenPayload;
  } catch {
    return null;
  }
}
