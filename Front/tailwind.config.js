/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#FACC15',
        'primary-hover': '#EAB308',
        secondary: '#EF4444',
        'secondary-hover': '#DC2626',
        // Light theme surfaces
        surface: '#FFFFFF',
        'surface-2': '#F9FAFB',
        'surface-3': '#F3F4F6',
        border: '#E5E7EB',
        'border-strong': '#D1D5DB',
        // Text
        'text-primary': '#111827',
        'text-secondary': '#374151',
        muted: '#6B7280',
        faint: '#9CA3AF',
        // Nav (kept dark)
        nav: '#000000',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      spacing: {
        '128': '32rem',
        '144': '36rem',
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.08)',
        'yellow': '0 4px 14px rgba(250,204,21,0.3)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
  safelist: [
    'bg-red-50', 'bg-green-50', 'bg-yellow-50', 'bg-blue-50',
    'text-red-700', 'text-green-700', 'text-yellow-700', 'text-blue-700',
    'border-red-200', 'border-green-200', 'border-yellow-200', 'border-blue-200',
  ],
}
