export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagenUrl?: string;
  cantidad: number;
}

export function agregarAlCarrito(producto: Omit<CartItem, 'cantidad'>) {
  const carrito = localStorage.getItem('carrito');
  let items: CartItem[] = [];

  if (carrito) {
    try {
      items = JSON.parse(carrito);
    } catch {
      items = [];
    }
  }

  // Buscar si el producto ya existe
  const existe = items.find(item => item.id === producto.id);
  
  if (existe) {
    existe.cantidad += 1;
  } else {
    items.push({ ...producto, cantidad: 1 });
  }

  localStorage.setItem('carrito', JSON.stringify(items));
  return items;
}

export function obtenerCarrito(): CartItem[] {
  const carrito = localStorage.getItem('carrito');
  if (!carrito) return [];
  
  try {
    return JSON.parse(carrito);
  } catch {
    return [];
  }
}

export function contarItemsEnCarrito(): number {
  return obtenerCarrito().reduce((sum, item) => sum + item.cantidad, 0);
}
