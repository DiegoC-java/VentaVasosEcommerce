import { obtenerUsuarioActual } from '@/lib/auth-utils';
import Link from 'next/link';

export default async function Header() {
  const usuario = await obtenerUsuarioActual();

  return (
    <header className="header">
      <div className="header-container">
        <Link href="/" className="logo">
          🥤 VASOS COPIAPÓ
        </Link>

        <nav className="nav">
          <Link href="/productos" className="nav-link">
            Productos
          </Link>
          <Link href="/carrito" className="nav-link">
            🛒 Carrito
          </Link>

          {usuario ? (
            <>
              <Link href={usuario.esAdmin ? '/admin' : '/mi-cuenta'} className="nav-link">
                👤 {usuario.email}
              </Link>
              <a
                href="/api/logout"
                className="nav-link logout"
              >
                Logout
              </a>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Login
              </Link>
              <Link href="/register" className="nav-link">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
