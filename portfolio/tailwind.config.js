/**
 * Tailwind theme = the Figma design tokens.
 * Colors point to CSS variables defined in src/css/tokens.css so they can be
 * changed in one place. Fluid sizes use fl(): the value equals the Figma value
 * at the 1728px design width and scales down to `min` on small screens.
 */
const DESIGN_WIDTH = 1728;
const fl = (max, min) =>
  `clamp(${+(min / 16).toFixed(4)}rem, ${+((max / DESIGN_WIDTH) * 100).toFixed(4)}vw, ${+(max / 16).toFixed(4)}rem)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,html}', './content/**/*.json'],
  theme: {
    screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px' },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: 'rgb(var(--c-white) / <alpha-value>)',
      black: 'rgb(var(--c-black) / <alpha-value>)',
      ink: 'rgb(var(--c-ink) / <alpha-value>)', // #191919 main dark
      coal: 'rgb(var(--c-coal) / <alpha-value>)', // #1A1A1A text on light
      night: 'rgb(var(--c-night) / <alpha-value>)', // #020202 projects bg
      graphite: 'rgb(var(--c-graphite) / <alpha-value>)', // #272727 nav
      cream: 'rgb(var(--c-cream) / <alpha-value>)', // #F8F0DE
      paper: 'rgb(var(--c-paper) / <alpha-value>)', // #FCF7EE
      sand: 'rgb(var(--c-sand) / <alpha-value>)', // #F5F2EA
      field: 'rgb(var(--c-field) / <alpha-value>)', // #FBFBFB inputs
      muted: 'rgb(var(--c-muted) / <alpha-value>)', // #756E5D labels
      slate: 'rgb(var(--c-slate) / <alpha-value>)', // #565D6A form labels
      stone: 'rgb(var(--c-stone) / <alpha-value>)', // #6E6A66 placeholders
      lime: 'rgb(var(--c-lime) / <alpha-value>)', // #DAF66E accent
      violet: 'rgb(var(--c-violet) / <alpha-value>)', // #5456D1
      pink: 'rgb(var(--c-pink) / <alpha-value>)', // #F0B9D9
      salmon: 'rgb(var(--c-salmon) / <alpha-value>)', // #F6B8AE
      select: 'rgb(var(--c-select) / <alpha-value>)', // #007AFF text-selection blue
      danger: 'rgb(var(--c-danger) / <alpha-value>)',
      success: 'rgb(var(--c-success) / <alpha-value>)',
    },
    fontFamily: {
      sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      display: ['Outfit', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      round: ['Quicksand', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      mono: ['"Space Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
    },
    extend: {
      fontSize: {
        // name: [size, lineHeight]  (values from Figma @1728)
        'hero-intro': ['0.875rem', '1.25'],
        'about-title': [fl(55, 34), '1.25'],
        'about-body': [fl(22, 17), '1.2'],
        'project-xl': [fl(77, 38), '1.5'],
        'project-lg': [fl(57, 28), '2.02'],
        'section-title': [fl(68, 38), '1.147'],
        'pack-title': [fl(46, 30), '1.087'],
        'pack-title-sm': [fl(40, 27), '1.05'],
        'process-title': [fl(55, 34), '1.018'],
        'step-title': [fl(28, 21), '1.714'],
        'step-body': [fl(18, 16), '1.194'],
        'testi-count': [fl(44.7, 30), '1.79'],
        'testi-xl': [fl(57.8, 34), '1.384'],
        quote: [fl(22, 18), '1.527'],
        'footer-title': [fl(36, 28), '1.26'],
        'footer-item': [fl(24, 16), '1.19'],
        'work-title': [fl(80, 44), '1.44'],
        'contact-xl': [fl(63, 34), '1.19'],
        'contact-lg': [fl(60, 28), '1.4'],
      },
      spacing: {
        gutter: 'var(--gutter)', // 146px @1728
        'gutter-md': 'var(--gutter-md)', // 122px
        'gutter-sm': 'var(--gutter-sm)', // 79px
        nav: 'var(--nav-h)',
      },
      maxWidth: { design: '1728px' },
      borderRadius: { card: '1rem', pack: '1.25rem', panel: 'var(--r-panel)', photo: '0.6875rem' },
      boxShadow: {
        nav: '0 4px 7px rgb(0 0 0 / 0.08)',
        'nav-scrolled': '0 8px 24px rgb(0 0 0 / 0.28)',
        card: '0 12px 24px rgb(0 0 0 / 0.2)',
        'card-hover': '0 20px 40px rgb(0 0 0 / 0.32)',
        window: '0 4px 8px rgb(0 0 0 / 0.2)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
