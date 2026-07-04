// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary:   '#1B4F72',
        secondary: '#2E86C1',
        success:   '#1E8449',
        warning:   '#B7950B',
        danger:    '#922B21',
        dark:      '#1C2833',
        neutral:   '#F4F6F7',
      },
    },
  },
  plugins: [],
};