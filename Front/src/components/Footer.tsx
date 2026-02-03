export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div>
          <h3 className="footer-title">Vasos Copiapó</h3>
          <p>Vasos de calidad para toda ocasión</p>
        </div>

        <div>
          <h3 className="footer-title">Enlaces</h3>
          <ul className="footer-list">
            <li><a href="/" className="footer-link">Inicio</a></li>
            <li><a href="/productos" className="footer-link">Productos</a></li>
            <li><a href="/contacto" className="footer-link">Contacto</a></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-title">Contacto</h3>
          <p>Email: info@vasoscopiapo.cl</p>
          <p>Teléfono: +56 9 1234 5678</p>
        </div>
      </div>

      <div className="footer-divider"></div>
      <p className="footer-copyright">
        © 2026 Vasos Copiapó. Todos los derechos reservados.
      </p>
    </footer>
  );
}
