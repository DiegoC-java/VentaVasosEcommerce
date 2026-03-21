export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

const LEGACY_CART_KEY = 'carrito';
const GUEST_CART_ID_KEY = 'guest_cart_id';

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  const cookie = document.cookie
    .split(';')
    .find((value) => value.trim().startsWith('auth_token='));
  return cookie ? cookie.split('=')[1] : null;
}

function getUserIdFromToken(token: string | null): number | null {
  if (!token) return null;

  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    const userId = Number(payload?.user_id);

    return Number.isFinite(userId) && userId > 0 ? userId : null;
  } catch {
    return null;
  }
}

function getGuestCartId(): string {
  if (typeof window === 'undefined') return 'default';

  const existing = localStorage.getItem(GUEST_CART_ID_KEY);
  if (existing) return existing;

  const newGuestId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem(GUEST_CART_ID_KEY, newGuestId);
  return newGuestId;
}

function getCartStorageKey(): string {
  if (typeof window === 'undefined') return LEGACY_CART_KEY;

  const userId = getUserIdFromToken(getAuthToken());
  if (userId) {
    return `${LEGACY_CART_KEY}:user:${userId}`;
  }

  return `${LEGACY_CART_KEY}:guest:${getGuestCartId()}`;
}

function readRawCartByKey(storageKey: string): CartItem[] {
  const carrito = localStorage.getItem(storageKey);
  if (!carrito) return [];

  try {
    return JSON.parse(carrito);
  } catch {
    return [];
  }
}

function migrateLegacyCartIfNeeded(storageKey: string): CartItem[] {
  const currentCart = readRawCartByKey(storageKey);
  if (currentCart.length > 0) return currentCart;

  const legacyCart = readRawCartByKey(LEGACY_CART_KEY);
  if (legacyCart.length === 0) return [];

  localStorage.setItem(storageKey, JSON.stringify(legacyCart));
  localStorage.removeItem(LEGACY_CART_KEY);
  return legacyCart;
}

export function guardarCarrito(items: CartItem[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(getCartStorageKey(), JSON.stringify(items));
}

export function limpiarCarrito() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(getCartStorageKey());
}

export function agregarAlCarrito(producto: Omit<CartItem, 'cantidad'>) {
  const storageKey = getCartStorageKey();
  const items = migrateLegacyCartIfNeeded(storageKey);

  // Buscar si el producto ya existe
  const existe = items.find(item => item.id === producto.id);
  
  if (existe) {
    existe.cantidad += 1;
  } else {
    items.push({ ...producto, cantidad: 1 });
  }

  localStorage.setItem(storageKey, JSON.stringify(items));
  return items;
}

export function obtenerCarrito(): CartItem[] {
  if (typeof window === 'undefined') return [];
  return migrateLegacyCartIfNeeded(getCartStorageKey());
}

export function contarItemsEnCarrito(): number {
  return obtenerCarrito().reduce((sum, item) => sum + item.cantidad, 0);
}

/**
 * Migra el carrito de invitado al carrito del usuario logueado
 * Llamar después de un login exitoso
 */
export function migrarCarritoAlUsuario(userId: number): CartItem[] {
  if (typeof window === 'undefined') return [];

  const guestCartId = localStorage.getItem(GUEST_CART_ID_KEY);
  if (!guestCartId) return [];

  const guestCartKey = `${LEGACY_CART_KEY}:guest:${guestCartId}`;
  const guestCart = readRawCartByKey(guestCartKey);
  
  if (guestCart.length === 0) return [];

  const userCartKey = `${LEGACY_CART_KEY}:user:${userId}`;
  const userCart = readRawCartByKey(userCartKey);

  const mergedCart = [...userCart];
  
  for (const guestItem of guestCart) {
    const existingIndex = mergedCart.findIndex(item => item.id === guestItem.id);
    if (existingIndex >= 0) {
      mergedCart[existingIndex].cantidad += guestItem.cantidad;
    } else {
      mergedCart.push(guestItem);
    }
  }

  localStorage.setItem(userCartKey, JSON.stringify(mergedCart));
  localStorage.removeItem(guestCartKey);
  localStorage.removeItem(GUEST_CART_ID_KEY);

  return mergedCart;
}

/**
 * Obtiene el carrito del invitado actual (sin migrar)
 */
export function obtenerCarritoInvitado(): CartItem[] {
  if (typeof window === 'undefined') return [];
  
  const guestCartId = localStorage.getItem(GUEST_CART_ID_KEY);
  if (!guestCartId) return [];
  
  return readRawCartByKey(`${LEGACY_CART_KEY}:guest:${guestCartId}`);
}

/**
 * Verifica si hay items en el carrito de invitado
 */
export function tieneCarritoInvitado(): boolean {
  return obtenerCarritoInvitado().length > 0;
}
