import { obtenerUsuarioActual } from '@/lib/auth-utils';
import Link from 'next/link';
import { SearchBar } from './SearchBar';

export default async function Header() {
  const usuario = await obtenerUsuarioActual();

  return (
    <header className="header">
      <div className="header-container">
        <Link href="/" className="logo">
          🥤 VASOS COPIAPÓ
        </Link>

        <div className="header-search">
          <SearchBar />
        </div>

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
                👤 {usuario.nombre || usuario.email}
              </Link>
              <a
                href="/api/logout"
                className="nav-link logout"
              >
                Salir
              </a>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Ingresar
              </Link>
              <Link href="/register" className="nav-link register-btn">
                Registrarse
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
