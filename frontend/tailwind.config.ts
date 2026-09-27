import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F2F6F3',
          100: '#E2ECE5',
          200: '#C5D9CC',
          300: '#A8C5B3',
          400: '#7FA68F',
          500: '#5A8D74',
          600: '#3F765D',
          700: '#315C4A',
          800: '#27483A',
          900: '#1E372C',
          950: '#14251E',
        },
        nature: {
          bg: '#F7F8F3',
          surface: '#FFFFFF',
          card: '#FAFBF7',
          muted: '#EEF2EA',
          border: '#DDE4DC',
          'border-subtle': '#E8EFE7',
          text: '#26332C',
          'text-secondary': '#46534B',
          'text-muted': '#7C877F',
        },
        calm: {
          success: '#4F8A63',
          warning: '#C89B52',
          danger: '#B85C5C',
          info: '#668FA3',
        },
      },
      boxShadow: {
        'nature-sm': '0 1px 2px 0 rgba(38, 51, 44, 0.05)',
        'nature-md': '0 4px 6px -1px rgba(38, 51, 44, 0.07), 0 2px 4px -2px rgba(38, 51, 44, 0.05)',
        'nature-lg': '0 10px 15px -3px rgba(38, 51, 44, 0.08), 0 4px 6px -4px rgba(38, 51, 44, 0.04)',
      },
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
