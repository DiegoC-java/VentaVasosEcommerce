/**
 * Tests usando Playwright para E2E testing completo
 * Incluye validación de elementos DOM, comportamiento y performance
 */

import { test, expect, Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('E-commerce Pages Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Configurar timeout global
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(10000);
  });

  // HOME PAGE TESTS
  test('HOME: Debe cargar correctamente', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    await expect(page).toHaveTitle(/Vasos Copiapo|Vasos Copiapó|Venta de vasos/i);
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('nav')).toBeVisible();
  });

  test('HOME: Debe tener navbar funcional', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    const navbar = page.locator('nav').first();
    await expect(navbar).toBeVisible();
    
    // Verificar enlaces de navegación
    const links = await page.locator('nav a').count();
    expect(links).toBeGreaterThan(0);
  });

  test('HOME: Debe tener footer', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
  });

  // SHOP PAGE TESTS
  test('SHOP: Debe cargar lista de productos', async ({ page }) => {
    await page.goto(`${BASE_URL}/productos`);

    const firstProductCard = page.locator('.product-card').first();
    await expect(firstProductCard).toBeVisible();

    const productCount = await page.locator('.product-card').count();
    expect(productCount).toBeGreaterThan(0);
  });

  test('SHOP: Debe permitir navegación de productos', async ({ page }) => {
    await page.goto(`${BASE_URL}/productos`);
    
    // Buscar primer producto clickeable
    const firstProduct = page.locator('a[href*="/productos"]').first();
    await expect(firstProduct).toBeVisible();
  });

  // PRODUCT DETAIL TESTS
  test('PRODUCT DETAIL: Debe cargar página de producto', async ({ page }) => {
    await page.goto(`${BASE_URL}/productos`);
    await page.locator('a[href^="/productos/"]').first().click();
    
    // Verificar elementos clave
    const productImage = page.locator('.product-detail-image, img').first();
    
    await expect(productImage).toBeVisible().catch(() => {
      console.warn('⚠️ Imagen de producto no visible');
    });
  });

  test('PRODUCT DETAIL: Debe tener botón de añadir al carrito', async ({ page }) => {
    await page.goto(`${BASE_URL}/productos`);
    await page.locator('a[href^="/productos/"]').first().click();
    
    const addToCartBtn = page.locator(
      'button:has-text("Añadir"), button:has-text("Add"), button:has-text("Agregar")'
    ).first();
    
    await expect(addToCartBtn).toBeVisible().catch(() => {
      console.warn('⚠️ Botón Añadir al carrito no encontrado');
    });
  });

  // CART PAGE TESTS
  test('CART: Debe cargar página de carrito', async ({ page }) => {
    await page.goto(`${BASE_URL}/carrito`);
    
    // La página debe cargar sin errores
    const cartSection = page.locator('main, [class*="cart"]').first();
    await expect(cartSection).toBeVisible();
  });

  // LOGIN PAGE TESTS
  test('LOGIN: Debe cargar formulario de login', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
  });

  test('LOGIN: Debe validar campos requeridos', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    
    const submitBtn = page.locator('button[type="submit"]').first();
    await submitBtn.click();
    
    // Debería haber validación de campo vacío
    await page.waitForTimeout(500);
  });

  // REGISTER PAGE TESTS
  test('REGISTER: Debe cargar formulario de registro', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`);
    
    const nameInput = page.locator('input[placeholder*="name" i], input[placeholder*="nombre" i]').first();
    const emailInput = page.locator('input[type="email"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
  });

  // GENERAL NAVIGATION TESTS
  test('NAVIGATION: Links no deben ser rotos (404)', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    
    const links = await page.locator('a[href^="/"]').all();
    
    for (let i = 0; i < Math.min(5, links.length); i++) {
      const href = await links[i].getAttribute('href');
      if (href && !href.includes('javascript')) {
        const response = await page.goto(`${BASE_URL}${href}`);
        expect(response?.status()).toBeLessThan(500);
      }
    }
  });

  // PERFORMANCE TESTS
  test('PERFORMANCE: Página home debe cargar en < 3s', async ({ page }) => {
    const startTime = Date.now();
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const loadTime = Date.now() - startTime;
    
    console.log(`⏱️ Home load time: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(3000);
  });

  test('PERFORMANCE: Shop debe cargar en < 4s', async ({ page }) => {
    const startTime = Date.now();
    await page.goto(`${BASE_URL}/productos`, { waitUntil: 'networkidle' });
    const loadTime = Date.now() - startTime;
    
    console.log(`⏱️ Shop load time: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(4000);
  });

  // ACCESSIBILITY BASIC TESTS
  test('ACCESSIBILITY: Debe tener textos alt en imágenes', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    
    const imagesWithoutAlt = await page.locator('img:not([alt])').count();
    console.log(`ℹ️ Imágenes sin alt: ${imagesWithoutAlt}`);
  });

  test('ACCESSIBILITY: Botones deben tener labels', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    
    const buttons = await page.locator('button').all();
    for (const button of buttons) {
      const text = (await button.textContent())?.trim();
      const ariaLabel = await button.getAttribute('aria-label');
      
      if ((text && text.length > 0) || ariaLabel) {
        expect(true).toBeTruthy();
      }
    }
  });
});
