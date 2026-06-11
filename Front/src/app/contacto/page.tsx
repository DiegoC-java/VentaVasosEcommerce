import Footer from '@/components/Footer';

export default function ContactoPage() {
  return (
    <>
      <main style={{ maxWidth: '900px', margin: '40px auto', padding: '0 20px' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '12px' }}>Contacto</h1>
        <p style={{ color: '#475569', marginBottom: '20px' }}>
          Si tienes dudas sobre productos, pedidos o despachos, escríbenos y te responderemos lo antes posible.
        </p>

        <section
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '16px',
            lineHeight: 1.7,
          }}
        >
          <p><strong>Email:</strong> info@chakanaglass.cl</p>
          <p><strong>Telefono:</strong> +56 9 1234 5678</p>
          <p><strong>Horario:</strong> Lunes a Viernes, 09:00 a 18:00</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
