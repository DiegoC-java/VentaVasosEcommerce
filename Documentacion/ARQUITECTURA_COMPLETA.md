# ARQUITECTURA Y ESTRATEGIA COMPLETA - E-COMMERCE VASOS

## 1. Infraestructura en AWS (El Monolito Modular en Contenedores)

**Servidor:** Instancia EC2 (VPS de AWS) bien dimensionada.

**Orquestación:** Docker Compose (descartado Kubernetes por costo y complejidad inicial).

**Contenedores Backend:** Un contenedor para el Proxy Inverso (Nginx/Traefik) que maneje el SSL, un contenedor para la API en Go, y un contenedor para la base de datos (PostgreSQL).

**Frontend:** La app en React + Tailwind se compila y se sirve estática (idealmente subida a un bucket S3 de AWS y distribuida por CloudFront para que cargue rapidísimo en todo Chile).

## 2. Pasarela de Pagos (Mercado Pago)

**Modelo:** Usar Checkout Pro para sacar al usuario a la pasarela de MP y no procesar tarjetas directamente (ahorra problemas de seguridad y normativas).

**Flujo Seguro:** El frontend pide pagar → Go crea la "Preferencia de Pago" → Frontend abre MP → Cliente paga → MP envía la confirmación a Go vía Webhook → Go valida el pago de forma oculta, descuenta el stock y genera la orden.

## 3. Concurrencia y Manejo de Stock (El problema del último vaso)

**Estrategia:** Transacciones ACID y bloqueos a nivel de fila en la base de datos (SELECT FOR UPDATE en SQL).

**Objetivo:** Si dos clientes compran el mismo último vaso al mismo milisegundo, la base de datos encola las peticiones. Atiende al primero, bloquea la fila, descuenta el stock, y cuando el segundo intenta comprar, su petición rebota por falta de inventario. Cero sobreventas.

## 4. Seguridad Perimetral y Defensas de la API

**CORS:** Configuración estricta en el backend (Go) para aceptar peticiones únicamente desde el dominio oficial del e-commerce.

**Rate Limiting:** Limitar la cantidad de peticiones por IP en el backend para mitigar ataques de denegación de servicio (DDoS) o fuerza bruta (especialmente en el login del administrador y endpoints de pago).

**Sanitización:** Validar y limpiar absolutamente todo input que venga desde el frontend antes de tocar la base de datos para prevenir inyecciones SQL.

## 5. Logística, Envíos y Cotización Dinámica

**Modelado de Datos:** La tabla de productos (vasos) debe incluir obligatoriamente peso, alto, ancho y largo.

**Cotización:** En el carrito, el cliente ingresa su comuna. El backend en Go toma las medidas de los productos y consulta en tiempo real la API del courier (Starken, Chilexpress, Bluexpress) para cobrar el despacho exacto según volumen y distancia.

## 6. Geolocalización y Confianza

**Estrategia:** Integrar un mapa interactivo (Google Maps/Mapbox) en el frontend mostrando la ubicación de la tienda principal o centro de distribución en Copiapó. Darle una cara física al negocio digital aumenta la conversión al transmitir seguridad a los compradores de otras regiones.

## 7. Presupuesto y Cobros (Estimación de Mercado)

**Desarrollo Full Stack:** Entre $1.500.000 y $3.000.000 CLP por armar todo a medida desde cero (pedir siempre 30% a 40% de adelanto).

**Mantención Mensual:** Entre $150.000 y $250.000 CLP. Esto incluye cubrir los costos mensuales de la infraestructura en AWS (EC2, ancho de banda, etc.) y tu disponibilidad para resolver bugs críticos o caídas, pero no incluye el desarrollo de nuevas funcionalidades.

---

## 8. Almacenamiento de Imágenes (Minio en AWS EC2)

**Estrategia:** En vez de pagar Amazon S3 por separado, levantamos un contenedor de Minio (que es 100% compatible con la API de S3) en el mismo servidor EC2 junto a Go y Nginx.

**Infraestructura:** Le conectamos a ese contenedor un volumen Amazon EBS (Elastic Block Store) con buenos gigas para guardar todas las fotos en HD de los vasos.

**Mantenimiento:** Programar un script simple para hacer "Snapshots" (respaldos) periódicos de ese volumen EBS en AWS, por si pasa cualquier cagada, no perder el catálogo visual del cliente.

## 9. Correos Transaccionales (Amazon SES)

**Servicio Exclusivo:** Usaremos Amazon SES (Simple Email Service) para centralizar todo dentro de la misma cuenta de AWS.

**Costos:** Prácticamente gratis. Cobran $0.10 USD por cada 1.000 correos enviados.

**El Cacho a resolver (Sandbox):** Al crear la cuenta, AWS te pone en modo "Sandbox" (solo puedes enviar correos a ti mismo). Hay que mandarles un ticket de soporte explicando que es un e-commerce real para que te liberen la cuenta y puedas mandarle los comprobantes de pago y números de seguimiento a los clientes finales. Tu backend en Go se conecta directo a SES usando el SDK de AWS.

## 10. SEO Técnico y Open Graph (Dynamic Rendering con Nginx + Go)

**El Problema:** Como usamos React puro (SPA), el HTML inicial viene vacío. Si alguien comparte un vaso por WhatsApp o Instagram, no sale ni la foto, ni el título, ni el precio.

**La Solución (Sin salir de la arquitectura actual):** Usar Nginx como detective.

1. Nginx lee el User-Agent de quien entra a la web.

2. Si entra un humano normal (Chrome, celular), Nginx le entrega la app de React tal cual para que navegue rápido.

3. Si Nginx detecta que es un bot (Googlebot, WhatsAppBot, FacebookBot), redirige esa petición a un endpoint especial de tu backend en Go.

4. Tu API en Go busca el vaso en PostgreSQL y le escupe al bot un HTML súper básico, pero que contiene las etiquetas `<meta>` (Open Graph) con el título, el precio y la URL de la foto en Minio. Así salvas el SEO y las previsualizaciones en redes sociales sin cambiar tu frontend.
