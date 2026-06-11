import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const ADMIN_PASSWORD_HASH =
  '$2b$12$lUqqu8DX.8y5kVJ57Hl35uIN/zO1NhdFX638oB1l5anCtMGZ9FJni';

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...');

  // === USUARIOS ===
  console.log('👥 Creando usuarios...');
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@chakanaglass.cl' },
    update: {
      passwordHash: ADMIN_PASSWORD_HASH,
    },
    create: {
      email: 'admin@chakanaglass.cl',
      passwordHash: ADMIN_PASSWORD_HASH,
      role: 'ADMIN',
      firstName: 'Admin',
      lastName: 'Sistema',
      phone: '+56912345678',
      city: 'SANTIAGO',
      region: 'SANTIAGO',
    },
  });

  const driver1 = await prisma.user.upsert({
    where: { email: 'driver@chakanaglass.cl' },
    update: {},
    create: {
      email: 'driver@chakanaglass.cl',
      passwordHash: '$2b$12$5cyBriwz9ITUht3TNaq/R.Azy4TZApRdUmrwbGvfFSSFe6/s9xnKO',
      role: 'DRIVER',
      firstName: 'Juan',
      lastName: 'Pérez',
      phone: '+56987654321',
      city: 'SANTIAGO',
      region: 'SANTIAGO',
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { email: 'cliente@example.com' },
    update: {},
    create: {
      email: 'cliente@example.com',
      passwordHash: '$2b$12$5cyBriwz9ITUht3TNaq/R.Azy4TZApRdUmrwbGvfFSSFe6/s9xnKO',
      role: 'CUSTOMER',
      firstName: 'María',
      lastName: 'González',
      phone: '+56956781234',
      address: 'Av. Libertador Bernardo O\'Higgins 1234',
      city: 'SANTIAGO',
      region: 'SANTIAGO',
    },
  });

  const driver2 = await prisma.user.upsert({
    where: { email: 'driver2@chakanaglass.cl' },
    update: {},
    create: {
      email: 'driver2@chakanaglass.cl',
      passwordHash: '$2b$12$5cyBriwz9ITUht3TNaq/R.Azy4TZApRdUmrwbGvfFSSFe6/s9xnKO',
      role: 'DRIVER',
      firstName: 'Pedro',
      lastName: 'Silva',
      phone: '+56945678901',
      city: 'CONCEPCION',
      region: 'BIO BIO',
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'cliente2@example.com' },
    update: {},
    create: {
      email: 'cliente2@example.com',
      passwordHash: '$2b$12$5cyBriwz9ITUht3TNaq/R.Azy4TZApRdUmrwbGvfFSSFe6/s9xnKO',
      role: 'CUSTOMER',
      firstName: 'Carlos',
      lastName: 'Muñoz',
      phone: '+56967890123',
      city: 'VALPARAISO',
      region: 'VALPARAISO',
    },
  });

  console.log(`✅ ${5} usuarios creados`);

  // === PRODUCTOS ===
  console.log('📦 Creando productos...');

  const products = [
    {
      sku: 'VASO-001',
      name: 'Vaso Térmico Clásico 500ml',
      description: 'Vaso térmico de acero inoxidable, mantiene bebidas frías por 24h y calientes por 12h',
      basePriceClp: 8990,
      stock: 150,
      material: 'acero',
      capacity: 500,
      color: 'negro',
      images: ['https://example.com/vaso1.jpg'],
      rating: 4.7,
      reviews: 89,
    },
    {
      sku: 'VASO-002',
      name: 'Vaso Vidrio Borosilicato 350ml',
      description: 'Vaso de vidrio resistente al calor, ideal para té y café',
      basePriceClp: 5990,
      stock: 200,
      material: 'vidrio',
      capacity: 350,
      color: 'transparente',
      images: ['https://example.com/vaso2.jpg'],
      rating: 4.5,
      reviews: 56,
    },
    {
      sku: 'VASO-003',
      name: 'Vaso Plástico Reutilizable 400ml',
      description: 'Vaso ecológico libre de BPA, perfecto para viaje',
      basePriceClp: 3990,
      stock: 300,
      material: 'plástico',
      capacity: 400,
      color: 'azul',
      images: ['https://example.com/vaso3.jpg'],
      rating: 4.2,
      reviews: 34,
    },
    {
      sku: 'VASO-004',
      name: 'Vaso Térmico Premium 750ml',
      description: 'Vaso térmico extra grande con aislamiento al vacío',
      basePriceClp: 12990,
      stock: 80,
      material: 'acero',
      capacity: 750,
      color: 'plata',
      images: ['https://example.com/vaso4.jpg'],
      rating: 4.9,
      reviews: 123,
    },
    {
      sku: 'VASO-005',
      name: 'Vaso Cerámica Artesanal 300ml',
      description: 'Vaso de cerámica hecho a mano, diseño único',
      basePriceClp: 6990,
      stock: 50,
      material: 'cerámica',
      capacity: 300,
      color: 'blanco',
      images: ['https://example.com/vaso5.jpg'],
      rating: 4.8,
      reviews: 67,
    },
    {
      sku: 'VASO-006',
      name: 'Vaso Deportivo 600ml',
      description: 'Vaso con tapa deportiva, a prueba de fugas',
      basePriceClp: 4990,
      stock: 250,
      material: 'plástico',
      capacity: 600,
      color: 'rojo',
      images: ['https://example.com/vaso6.jpg'],
      rating: 4.6,
      reviews: 45,
    },
    {
      sku: 'VASO-007',
      name: 'Vaso Cerveza Cristal 500ml',
      description: 'Vaso alto tipo pilsner para cerveza',
      basePriceClp: 2990,
      stock: 400,
      material: 'vidrio',
      capacity: 500,
      color: 'transparente',
      images: ['https://example.com/vaso7.jpg'],
      rating: 4.3,
      reviews: 78,
    },
    {
      sku: 'VASO-008',
      name: 'Vaso Térmico Oficina 450ml',
      description: 'Vaso compacto ideal para escritorio',
      basePriceClp: 7490,
      stock: 180,
      material: 'acero',
      capacity: 450,
      color: 'gris',
      images: ['https://example.com/vaso8.jpg'],
      rating: 4.5,
      reviews: 92,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
  }

  console.log(`✅ ${products.length} productos creados`);

  // === ÓRDENES DE EJEMPLO ===
  console.log('🛒 Creando órdenes de ejemplo...');

  const order1 = await prisma.order.create({
    data: {
      userId: customer1.id,
      orderNumber: `ORD-${Date.now()}-001`,
      status: 'DELIVERED',
      currencyCode: 'CLP',
      totalAmount: 23960,
      shippingCost: 3000,
      taxAmount: 3836,
      paymentId: 'PAY-1234567890',
      paymentStatus: 'COMPLETED',
      region: 'SANTIAGO',
      estimatedDelivery: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      lockedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      items: {
        create: [
          {
            productId: 1,
            quantity: 2,
            unitPrice: 8990,
            subtotal: 17980,
          },
          {
            productId: 2,
            quantity: 1,
            unitPrice: 5990,
            subtotal: 5990,
          },
        ],
      },
    },
  });

  const order2 = await prisma.order.create({
    data: {
      userId: customer2.id,
      orderNumber: `ORD-${Date.now()}-002`,
      status: 'PROCESSING',
      currencyCode: 'CLP',
      totalAmount: 16970,
      shippingCost: 2500,
      taxAmount: 2715,
      paymentId: 'PAY-0987654321',
      paymentStatus: 'COMPLETED',
      region: 'VALPARAISO',
      estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      lockedAt: new Date(),
      items: {
        create: [
          {
            productId: 3,
            quantity: 3,
            unitPrice: 3990,
            subtotal: 11970,
          },
          {
            productId: 6,
            quantity: 1,
            unitPrice: 4990,
            subtotal: 4990,
          },
        ],
      },
    },
  });

  console.log(`✅ 2 órdenes creadas`);

  // === ENVÍOS ===
  console.log('🚚 Creando envíos...');

  await prisma.shipment.create({
    data: {
      trackingId: `TRACK-${Date.now()}-001`,
      orderId: order1.id,
      driverId: driver1.id,
      status: 'DELIVERED',
      currentLat: -33.4489,
      currentLng: -70.6693,
      destLat: -33.4489,
      destLng: -70.6693,
      actualDelivery: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.shipment.create({
    data: {
      trackingId: `TRACK-${Date.now()}-002`,
      orderId: order2.id,
      driverId: driver2.id,
      status: 'PACKING',
      destLat: -33.0458,
      destLng: -71.6197,
      estimatedEta: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  });

  console.log(`✅ 2 envíos creados`);

  console.log('');
  console.log('✨ Seed completado exitosamente!');
  console.log('');
  console.log('📝 Datos de prueba:');
  console.log('   Admin: admin@chakanaglass.cl / admindiegokwk14@');
  console.log('   Driver: driver@chakanaglass.cl / admin123');
  console.log('   Cliente: cliente@example.com / admin123');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
