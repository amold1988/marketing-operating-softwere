/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy:   { DEFAULT: '#142B45', dark: '#0d1f33', light: '#1e3d5a' },
        teal:   { DEFAULT: '#16A6A1', light: '#39BFC4', dark: '#0d7a76' },
        gold:   { DEFAULT: '#E9B44C', light: '#f0c96a', dark: '#c49028' },
        surface:{ DEFAULT: '#F3F5F7', card: '#FFFFFF' },
        text:   { DEFAULT: '#283441', muted: '#5a7a94', light: '#8aaccc' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        modal:'0 20px 60px rgba(0,0,0,0.15)',
      },
      borderRadius: { DEFAULT: '8px', card: '10px', xl: '14px' },
    },
  },
  plugins: [],
};
