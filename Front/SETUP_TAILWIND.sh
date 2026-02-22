#!/bin/bash

# INSTALACIÓN RÁPIDA DE DEPENDENCIAS CON TAILWIND CSS

echo "🎨 Instalando dependencias con Tailwind CSS..."

cd Front

# Instalar todas las dependencias
pnpm install

echo "✅ Instalación completada!"
echo ""
echo "📋 Próximos pasos:"
echo ""
echo "1. Inicia el servidor de desarrollo:"
echo "   pnpm run dev"
echo ""
echo "2. Abre http://localhost:3000 en tu navegador"
echo ""
echo "3. Empieza a usar Tailwind CSS en tus componentes:"
echo "   <div className=\"bg-blue-500 text-white p-4 rounded-lg\">"
echo "     ¡Hola Tailwind!"
echo "   </div>"
echo ""
echo "📚 GUÍAS ÚTILES:"
echo ""
echo "✓ Lee TAILWIND_GUIDE.md para documentación completa"
echo "✓ Ve SHOP_EXAMPLE.tsx para ver componentes en acción"
echo "✓ Usa src/components/TailwindComponents.tsx para componentes reutilizables"
echo ""
echo "💡 TIPS:"
echo "   - Instala 'Tailwind CSS IntelliSense' en VSCode"
echo "   - No uses CSS en línea, usa clases"
echo "   - Siempre usa prefijos responsivos: sm:, md:, lg:"
echo ""
echo "🚀 ¡Listo para crear algo hermoso!"
