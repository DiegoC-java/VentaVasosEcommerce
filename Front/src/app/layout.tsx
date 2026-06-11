import type { Metadata } from 'next';
import Header from '@/components/Header';
import { AuthProvider } from '@/components/providers/AuthProvider';
import '@/Diseño/globals.css';
import '@/Diseño/navbar.css';
import '@/Diseño/footer.css';
import '@/Diseño/auth.css';
import '@/Diseño/account.css';
import '@/Diseño/shop.css';
import '@/Diseño/sidebar.css';
import '@/Diseño/product-detail.css';
import '@/Diseño/cart.css';
import '@/Diseño/checkout.css';

export const metadata: Metadata = {
  title: 'chakanaglass - Venta de vasos de calidad',
  description: 'Los mejores vasos para todas tus ocasiones',
  icons: {
    icon: '/indigena.webp',
    shortcut: '/indigena.webp',
    apple: '/indigena.webp',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <AuthProvider>
          <Header />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
