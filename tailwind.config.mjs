/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        // Editorial Industrial tokens
        canvas: '#F7F7F5',
        surface: '#FFFFFF',
        muted: '#EFEFED',
        line: '#E7E8E5',
        'line-strong': '#8A9094',
        ink: {
          DEFAULT: '#202326',
          muted: '#5F666B'
        },
        technical: '#92999E',
        brand: {
          DEFAULT: '#2880D8',
          strong: '#1F6FBF',
          deep: '#0A2540'
        },
        action: {
          DEFAULT: '#F26A38',
          hover: '#C94F25',
          soft: '#FCE9E1'
        },
        success: '#397A59',
        warning: '#A66A22',
        danger: '#B84242',
        'brand-yellow': '#F8D808',

        // Legacy aliases — keep existing classes working
        primary: {
          DEFAULT: '#2880D8',
          dark: '#202326',
          light: '#1F6FBF'
        },
        secondary: {
          DEFAULT: '#F26A38',
          light: '#FF8A5C',
          dark: '#C94F25'
        },
        accent: {
          yellow: '#F8D808',
          gold: '#A66A22',
          blue: '#2880D8'
        },
        background: {
          base: '#F7F7F5',
          dark: '#202326'
        },
        text: {
          primary: '#202326',
          secondary: '#5F666B'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }]
      },
      boxShadow: {
        brand: '0 18px 45px -18px rgba(10, 37, 64, 0.35)',
        soft: '0 1px 2px rgba(32, 35, 38, 0.05), 0 1px 3px rgba(32, 35, 38, 0.06)',
        overlay: '0 20px 45px -20px rgba(32, 35, 38, 0.35)'
      }
    }
  },
  plugins: []
}
