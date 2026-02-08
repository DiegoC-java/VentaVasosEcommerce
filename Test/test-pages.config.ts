/**
 * Configuración de pruebas para las páginas del e-commerce
 * Define todas las rutas y validaciones necesarias
 */

export const TEST_CONFIG = {
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  timeout: 10000,
  retries: 2,
};

export const PAGES_TO_TEST = [
  {
    name: 'Página de Inicio',
    url: '/',
    requiredElements: ['<header', '<footer', '<nav'],
    expectedTitle: 'Home',
  },
  {
    name: 'Tienda / Shop',
    url: '/shop',
    requiredElements: ['<main', '<div', 'shop'],
    expectedTitle: 'Shop',
  },
  {
    name: 'Detalle de Producto',
    url: '/productos/1',
    requiredElements: ['<main', '<img', 'producto'],
    expectedTitle: 'Product',
  },
  {
    name: 'Carrito',
    url: '/carrito',
    requiredElements: ['<main', 'carrito'],
    expectedTitle: 'Cart',
  },
  {
    name: 'Login',
    url: '/login',
    requiredElements: ['<form', 'input', 'type="password"'],
    expectedTitle: 'Login',
  },
  {
    name: 'Registro',
    url: '/register',
    requiredElements: ['<form', 'input', 'type="email"'],
    expectedTitle: 'Register',
  },
  {
    name: 'Mi Cuenta',
    url: '/account',
    requiredElements: ['<main'],
    expectedTitle: 'Account',
    requiresAuth: true,
  },
];

export const COMMON_ISSUES = {
  missingElement: 'Elemento requerido no encontrado',
  serverError: 'Error del servidor (500)',
  notFound: 'Página no encontrada (404)',
  timeout: 'Timeout en carga de página',
  navigationError: 'Error en navegación',
};
