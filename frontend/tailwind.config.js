/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Mono"', 'monospace'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        night: '#0a0a0f',
        void: '#0f0f1a',
        surface: '#141420',
        panel: '#1a1a2e',
        border: '#252540',
        accent: '#6c63ff',
        'accent-dim': '#4a4380',
        plasma: '#00d4ff',
        'plasma-dim': '#0099bb',
        success: '#00e5a0',
        warning: '#ffb800',
        danger: '#ff4757',
        muted: '#6b6b8a',
        dim: '#9999bb',
        bright: '#e0e0ff',
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        slideIn: {
          from: { opacity: 0, transform: 'translateY(12px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
