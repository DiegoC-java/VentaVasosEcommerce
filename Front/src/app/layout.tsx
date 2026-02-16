import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import '@/Diseño/globals.css';
import '@/Diseño/navbar.css';
import '@/Diseño/footer.css';
import '@/Diseño/auth.css';
import '@/Diseño/account.css';
import '@/Diseño/shop.css';
import '@/Diseño/sidebar.css';
import '@/Diseño/product-detail.css';
import '@/Diseño/cart.css';

export const metadata: Metadata = {
  title: 'Vasos Copiapó - Venta de vasos de calidad',
  description: 'Los mejores vasos para todas tus ocasiones',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
