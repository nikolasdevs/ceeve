import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Purple — brand, CTAs, scores, active states only
        purple: {
          950: '#3B0764',
          900: '#4A1A8C',
          800: '#5B21B6', // primary
          700: '#7C3AED',
          400: '#A78BFA',
          300: '#C4B5FD',
          50:  '#EDE9FE',
        },
        // Ink — all text and neutral surfaces
        ink: {
          DEFAULT: '#0C0C0E',
          2: '#3A3A42',
          3: '#7A7A85',
          4: '#B0B0BA',
        },
        rule:    '#E8E8ED',
        surface: '#F7F7F9',
        // Semantic — score bands and status only
        pass: {
          text: '#166534',
          bg:   '#F0FDF4',
          border: '#BBF7D0',
        },
        review: {
          text: '#92400E',
          bg:   '#FFFBEB',
          border: '#FDE68A',
        },
        fail: {
          text: '#C53030',
          bg:   '#FFF5F5',
          border: '#FED7D7',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        chip:  '4px',
        btn:   '6px',
        input: '7px',
        card:  '10px',
      },
      fontSize: {
        '2xs': ['10.5px', { lineHeight: '1.4' }],
        xs:    ['12px',   { lineHeight: '1.5' }],
        sm:    ['13px',   { lineHeight: '1.5' }],
        base:  ['13.5px', { lineHeight: '1.6' }],
        lg:    ['16px',   { lineHeight: '1.5' }],
        xl:    ['22px',   { lineHeight: '1.3' }],
        '2xl': ['36px',   { lineHeight: '1.1' }],
      },
      maxWidth: {
        content: '1080px',
        form:    '640px',
        drawer:  '480px',
      },
      boxShadow: {
        focus:        '0 0 0 3px rgba(91, 33, 182, 0.10)',
        'focus-error': '0 0 0 3px rgba(239, 68, 68, 0.10)',
      },
    },
  },
  plugins: [],
}

export default config
