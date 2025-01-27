import { transform } from '@chakra-ui/react';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      animation: {
        custompulse: 'custompulse 1.5s ease-in-out infinite alternate', // Custom fadeIn animation
        custompulsezoom: 'custompulsezoom 1.2s ease-in-out infinite alternate', // Custom fadeIn animation
      },
      keyframes: {
        custompulse: {
          '0%': {
            boxShadow: '0 0 0 0 rgba(255, 0, 0, 0.5)', // No shadow initially
          },
          '35%': {
            boxShadow: '0 0 3px 3px rgba(255, 0, 0, 0.5)', // Expanding shadow
          },
          '50%': {
            boxShadow: '0 0 1px 1px rgba(255, 0, 0, 0.5)', // Expanding shadow
          },
          '65%': {
            boxShadow: '0 0 3px 3px rgba(255, 0, 0, 0.5)', // Expanding shadow
          },
          '100%': {
            boxShadow: '0 0 0 0 rgba(255, 0, 0, 0.5)', // Returning to no shadow
          },
        },
        custompulsezoom: {
          '0%': {
            transform: 'scale(1.0)', // Normal size
          },
          '30%': {
            transform: 'scale(1.3)', // Expands slightly
          },
          '50%': {
            transform: 'scale(1.1)', // Contracts back to normal
          },
          '70%': {
            transform: 'scale(1.3)', // Expands slightly again
          },
          '100%': {
            transform: 'scale(1.0)', // Back to normal
          },
        },
      },
    },
  },
  plugins: [],
}