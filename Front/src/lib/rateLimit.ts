import { redis } from './redis';

export async function verificarRateLimit(key: string, limite: number = 5, ventanaSegundos: number = 60): Promise<boolean> {
  const contador = await redis.incr(key);

  if (contador === 1) {
    await redis.expire(key, ventanaSegundos);
  }

  return contador <= limite;
}

export async function limpiarRateLimit(key: string): Promise<void> {
  await redis.del(key);
}
