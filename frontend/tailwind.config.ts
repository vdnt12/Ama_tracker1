import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Amazon India-inspired palette
        navy: {
          DEFAULT: '#131A22',
          light: '#232F3E',
        },
        orange: {
          DEFAULT: '#E47911',
          dark: '#B12704',
        },
        green: {
          DEFAULT: '#067D62',
        },
        terracotta: {
          DEFAULT: '#C7511F',
        },
        background: '#F7F8FA',
        surface: '#FFFFFF',
        text: {
          primary: '#0F1111',
          secondary: '#565959',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'lg': '8px',
      },
    },
  },
  plugins: [],
}
export default config
