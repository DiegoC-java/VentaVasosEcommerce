'use client';

import { useState } from 'react';
import { STORE_INFO } from '@/constants/checkout';

export default function Footer() {
  const [mapOpen, setMapOpen] = useState(false);

  const lat = STORE_INFO.latitude;
  const lng = STORE_INFO.longitude;
  const delta = 0.008;
  const largeDelta = 0.025;

  const mapSrcSmall =
    `https://www.openstreetmap.org/export/embed.html` +
    `?bbox=${lng - delta},${lat - delta},${lng + delta},${lat + delta}` +
    `&layer=mapnik&marker=${lat},${lng}`;

  const mapSrcLarge =
    `https://www.openstreetmap.org/export/embed.html` +
    `?bbox=${lng - largeDelta},${lat - largeDelta},${lng + largeDelta},${lat + largeDelta}` +
    `&layer=mapnik&marker=${lat},${lng}`;

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <>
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
            <button
              className="footer-map-wrapper footer-map-clickable"
              onClick={() => setMapOpen(true)}
              aria-label="Ampliar mapa"
              type="button"
            >
              <iframe
                src={mapSrcSmall}
                width="100%"
                height="160"
                style={{ border: 0, borderRadius: '6px', display: 'block', pointerEvents: 'none' }}
                loading="lazy"
                title="Ubicación de la tienda"
              />
              <div className="footer-map-expand-hint">
                <span>Ampliar mapa</span>
              </div>
            </button>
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

      {mapOpen && (
        <div
          className="footer-map-modal-overlay"
          onClick={() => setMapOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="footer-map-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="footer-map-modal-header">
              <div>
                <p className="footer-map-modal-name">{STORE_INFO.name}</p>
                <p className="footer-map-modal-address">{STORE_INFO.address}</p>
              </div>
              <button
                className="footer-map-modal-close"
                onClick={() => setMapOpen(false)}
                aria-label="Cerrar mapa"
                type="button"
              >
                ✕
              </button>
            </div>
            <iframe
              src={mapSrcLarge}
              width="100%"
              height="420"
              style={{ border: 0, display: 'block' }}
              loading="lazy"
              title="Mapa ampliado de la tienda"
            />
            <div className="footer-map-modal-footer">
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-map-modal-gmaps"
              >
                Abrir en Google Maps →
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
