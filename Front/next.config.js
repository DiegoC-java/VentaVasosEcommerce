require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'example.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.s3.amazonaws.com',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/**',
      },
    ],
  },
  headers: async () => {
    const isDev = process.env.NODE_ENV === 'development';

    // Extraer solo el origen (scheme+host+port) de la URL de la API para el CSP.
    // La spec de CSP requiere que las URLs con path sin trailing slash solo coincidan
    // con esa URL exacta, bloqueando las sub-rutas. Usando solo el origen se permite
    // cualquier path bajo ese host.
    const apiOrigin = (() => {
      try {
        const raw = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
        const u = new URL(raw);
        return `${u.protocol}//${u.host}`;
      } catch {
        return 'http://localhost:8080';
      }
    })();

    // CSP: en dev permite 'unsafe-eval' para hot-reload de Next.js
    const cspDirectives = [
      "default-src 'self'",
      // Scripts: propio dominio + NextAuth + Google OAuth
      isDev
        ? "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://accounts.google.com"
        : "script-src 'self' 'unsafe-inline' https://accounts.google.com https://sdk.mercadopago.com",
      // Estilos: propio + inline (Tailwind genera estilos inline)
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      // Fuentes
      "font-src 'self' https://fonts.gstatic.com",
      // Imágenes: propio + MinIO + S3 + Cloudinary + Google (avatares OAuth)
      "img-src 'self' data: blob: https: http://localhost:* http://minio:*",
      // Conexiones: API gateway + MercadoPago
      `connect-src 'self' ${apiOrigin} https://api.mercadopago.com https://accounts.google.com`,
      // Frames: MercadoPago checkout + OpenStreetMap (mapa tienda en footer)
      "frame-src https://www.mercadopago.com https://www.mercadolibre.com https://www.openstreetmap.org",
      // Objetos: ninguno
      "object-src 'none'",
      // Base URI: solo propio
      "base-uri 'self'",
      // Form: solo propio
      "form-action 'self'",
    ].join('; ');

    const securityHeaders = [
      { key: 'X-DNS-Prefetch-Control',   value: 'on' },
      { key: 'X-Frame-Options',          value: 'DENY' },
      { key: 'X-Content-Type-Options',   value: 'nosniff' },
      { key: 'X-XSS-Protection',         value: '1; mode=block' },
      { key: 'Referrer-Policy',          value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy',       value: 'geolocation=(), microphone=(), camera=()' },
      { key: 'Content-Security-Policy',  value: cspDirectives },
      // HSTS solo en producción (no rompe localhost)
      ...(!isDev ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
    ];

    return [
      {
        // Aplica headers de seguridad a todas las rutas excepto las de API internas
        source: '/((?!api/).*)',
        headers: securityHeaders,
      },
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          // En producción restringir al dominio real
          { key: 'Access-Control-Allow-Origin', value: isDev ? '*' : (process.env.NEXTAUTH_URL || '*') },
          { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Content-Type, Authorization' },
        ],
      },
    ];
  }
};

module.exports = nextConfig;
