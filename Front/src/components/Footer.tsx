import { STORE_INFO } from '@/constants/checkout';

export default function Footer() {
  const lat = STORE_INFO.latitude;
  const lng = STORE_INFO.longitude;
  const delta = 0.008;

  const mapSrc =
    `https://www.openstreetmap.org/export/embed.html` +
    `?bbox=${lng - delta},${lat - delta},${lng + delta},${lat + delta}` +
    `&layer=mapnik` +
    `&marker=${lat},${lng}`;

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <footer className="footer">
      <div className="footer-container">
        <div>
          <h3 className="footer-title">chakanaglass</h3>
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
          <p>Email: info@chakanaglass.cl</p>
          <p>{STORE_INFO.phone}</p>
          <p className="footer-hours">{STORE_INFO.hours}</p>
        </div>

        <div>
          <h3 className="footer-title">Encuéntranos</h3>
          <p className="footer-store-address">{STORE_INFO.address}</p>
          <div className="footer-map-wrapper">
            <iframe
              src={mapSrc}
              width="100%"
              height="160"
              style={{ border: 0, borderRadius: '6px', display: 'block' }}
              loading="lazy"
              title="Ubicación de la tienda"
            />
          </div>
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-map-link"
          >
            Abrir en Google Maps →
          </a>
        </div>
      </div>

      <div className="footer-divider"></div>
      <p className="footer-copyright">
        © 2026 chakanaglass. Todos los derechos reservados.
      </p>
    </footer>
  );
}
