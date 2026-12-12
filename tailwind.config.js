/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
          hover: 'var(--accent-hover)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-background)',
          foreground: 'var(--sidebar-foreground)',
          primary: 'var(--sidebar-primary)',
          'primary-foreground': 'var(--sidebar-primary-foreground)',
          accent: 'var(--sidebar-accent)',
          'accent-foreground': 'var(--sidebar-accent-foreground)',
          border: 'var(--sidebar-border)',
          ring: 'var(--sidebar-ring)',
        },
        surface: {
          hover: 'var(--surface-hover)',
          dark: 'var(--surface-dark)',
          'dark-hover': 'var(--surface-dark-hover)',
        },
        success: {
          DEFAULT: 'var(--success-text)',
          foreground: 'var(--success-surface)',
          surface: 'var(--success-surface)',
        },
        warning: {
          DEFAULT: 'var(--warning-text)',
          foreground: 'var(--warning-surface)',
          surface: 'var(--warning-surface)',
        },
        danger: {
          DEFAULT: 'var(--danger-text)',
          foreground: 'var(--danger-surface)',
          surface: 'var(--danger-surface)',
          hover: 'var(--danger-text)',
        },
        info: {
          DEFAULT: 'var(--info-text)',
          foreground: 'var(--info-surface)',
          surface: 'var(--info-surface)',
        },
        navy: {
          DEFAULT: 'var(--text-primary)',
          50: 'var(--surface-auxiliary)',
          100: 'var(--border-subtle)',
          200: 'var(--border-control)',
          300: 'var(--text-muted)',
          400: 'var(--text-muted)',
          500: 'var(--text-muted)',
          600: 'var(--text-primary)',
          700: 'var(--text-primary)',
          800: 'var(--surface-dark-hover)',
          900: 'var(--surface-dark)',
          950: 'var(--surface-dark)',
        },
        bg: {
          DEFAULT: 'var(--surface-primary)',
          white: 'var(--surface-primary)',
        },
        triage: {
          red: 'var(--danger-text)',
          'red-light': 'var(--danger-surface)',
          orange: 'var(--warning-text)',
          'orange-light': 'var(--warning-surface)',
          yellow: 'var(--warning-text)',
          'yellow-light': 'var(--warning-surface)',
          'light-green': 'var(--success-text)',
          'light-green-light': 'var(--success-surface)',
          green: 'var(--success-text)',
          'green-light': 'var(--success-surface)',
        },
      },
      fontFamily: {
        sans: ['var(--font-ui)'],
      },
      borderRadius: {
        lg: 'var(--radius-control)',
        md: 'var(--radius-control)',
        sm: 'var(--radius-control)',
        xl: 'var(--radius-panel)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-popover)',
        elevated: 'var(--shadow-popover)',
      },
      animation: {
        'fade-in': 'fadeIn var(--motion-fast) ease-out',
        'slide-in': 'slideIn var(--motion-fast) ease-out',
        'slide-up': 'slideUp var(--motion-fast) ease-out',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
