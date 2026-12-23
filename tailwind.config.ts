import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8EC',
        paper: '#FFFFFF',
        sand: '#F4E9D8',
        ink: '#2B2A33',
        muted: '#7A6F62',
        orange: '#FF9A5C',
        sunny: '#FFD166',
        rose: '#FF7A90',
        mint: '#6FC7B8',
      },
      fontFamily: {
        sans: [
          'Nunito',
          'PingFang SC',
          'Microsoft YaHei',
          'Noto Sans CJK SC',
          'WenQuanYi Micro Hei',
          'sans-serif',
        ],
      },
      boxShadow: {
        sticker: '4px 4px 0 0 #2B2A33',
        'sticker-sm': '2px 2px 0 0 #2B2A33',
      },
      keyframes: {
        'pet-breathe': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-4px) scale(1.015)' },
        },
        'pet-bounce-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.94)' },
          '70%': { opacity: '1', transform: 'translateY(-3px) scale(1.02)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'pet-pop': {
          '0%': { transform: 'scale(1)' },
          '45%': { transform: 'scale(1.06) rotate(-2deg)' },
          '100%': { transform: 'scale(1)' },
        },
        'cat-blink': {
          '0%, 90%, 100%': { transform: 'scaleY(1)' },
          '92%, 96%': { transform: 'scaleY(0.12)' },
        },
        'cat-tail': {
          '0%, 100%': { transform: 'rotate(-8deg)' },
          '50%': { transform: 'rotate(10deg)' },
        },
        'heart-float': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.8)' },
          '30%': { opacity: '1', transform: 'translateY(-2px) scale(1.05)' },
          '100%': { opacity: '0', transform: 'translateY(-18px) scale(1.2)' },
        },
        'zzz-float': {
          '0%': { opacity: '0', transform: 'translateY(4px) translateX(0)' },
          '30%': { opacity: '0.9' },
          '100%': { opacity: '0', transform: 'translateY(-14px) translateX(8px)' },
        },
      },
      animation: {
        'pet-breathe': 'pet-breathe 3.2s ease-in-out infinite',
        'pet-bounce-in': 'pet-bounce-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'pet-pop': 'pet-pop 0.45s ease-in-out',
        'cat-blink': 'cat-blink 4.8s ease-in-out infinite',
        'cat-tail': 'cat-tail 2.4s ease-in-out infinite',
        'heart-float': 'heart-float 1.2s ease-out both',
        'zzz-float': 'zzz-float 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [animate],
};

export default config;
