/**
 * Script principal de pruebas de páginas
 * Verifica la accesibilidad y elementos críticos de cada página
 */

import fetch from 'node-fetch';
import { TEST_CONFIG, PAGES_TO_TEST } from './test-pages.config';

interface TestResult {
  page: string;
  url: string;
  passed: boolean;
  statusCode?: number;
  errors: string[];
  responseTime: number;
}

const results: TestResult[] = [];

async function testPage(pageConfig: typeof PAGES_TO_TEST[0]): Promise<TestResult> {
  const testResult: TestResult = {
    page: pageConfig.name,
    url: pageConfig.url,
    passed: true,
    errors: [],
    responseTime: 0,
  };

  try {
    const startTime = Date.now();
    const response = await fetch(`${TEST_CONFIG.baseUrl}${pageConfig.url}`, {
      timeout: TEST_CONFIG.timeout,
    });
    const responseTime = Date.now() - startTime;
    testResult.responseTime = responseTime;
    testResult.statusCode = response.status;

    // Verificar código de estado
    if (response.status !== 200) {
      testResult.passed = false;
      testResult.errors.push(`Status ${response.status}: ${response.statusText}`);
      return testResult;
    }

    // Verificar que contiene HTML válido
    const html = await response.text();
    if (!html || html.length < 100) {
      testResult.passed = false;
      testResult.errors.push('Respuesta HTML muy corta o vacía');
      return testResult;
    }

    // Verificar elementos críticos (básico sin DOM parsing completo)
    for (const element of pageConfig.requiredElements) {
      if (!html.includes(element) && !html.includes(element.replace(/[[\]]/g, ''))) {
        testResult.errors.push(`Elemento no encontrado: ${element}`);
      }
    }

    if (testResult.errors.length > 0) {
      testResult.passed = false;
    }

  } catch (error) {
    testResult.passed = false;
    const errorMessage = error instanceof Error ? error.message : String(error);
    testResult.errors.push(errorMessage);
  }

  return testResult;
}

async function runAllTests() {
  console.log('🧪 Iniciando pruebas de páginas...\n');
  console.log(`Base URL: ${TEST_CONFIG.baseUrl}`);
  console.log(`Timeout: ${TEST_CONFIG.timeout}ms\n`);

  for (const page of PAGES_TO_TEST) {
    process.stdout.write(`Testing: ${page.name}... `);
    const result = await testPage(page);
    results.push(result);

    if (result.passed) {
      console.log(`✅ OK (${result.responseTime}ms)`);
    } else {
      console.log(`❌ FAILED`);
      result.errors.forEach(err => console.log(`   └─ ${err}`));
    }
  }

  // Resumen
  printSummary();
}

function printSummary() {
  console.log('\n' + '='.repeat(60));
  console.log('📊 RESUMEN DE PRUEBAS');
  console.log('='.repeat(60));

  const totalTests = results.length;
  const passedTests = results.filter(r => r.passed).length;
  const failedTests = totalTests - passedTests;
  const avgResponseTime = Math.round(
    results.reduce((sum, r) => sum + r.responseTime, 0) / totalTests
  );

  console.log(`\nTotal de páginas: ${totalTests}`);
  console.log(`✅ Pasadas: ${passedTests}`);
  console.log(`❌ Fallidas: ${failedTests}`);
  console.log(`⏱️ Tiempo promedio: ${avgResponseTime}ms\n`);

  if (failedTests > 0) {
    console.log('Páginas con problemas:');
    results
      .filter(r => !r.passed)
      .forEach(r => {
        console.log(`\n  ${r.page} (${r.url})`);
        console.log(`  Status: ${r.statusCode || 'No response'}`);
        r.errors.forEach(err => console.log(`  └─ ${err}`));
      });
  }

  console.log('\n' + '='.repeat(60));
  process.exit(failedTests > 0 ? 1 : 0);
}

// Ejecutar pruebas
runAllTests().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
