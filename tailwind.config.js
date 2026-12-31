/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/templates/**/*.njk",
        "./src/pages/**/*.njk",
        "./src/data/translations.json",
        "./src/scripts/**/*.js",
        "./cv/*.html",
        "./cv/*.js",
        "./banner/*.js",
        "./src/templates/404.njk",
        "./404.html",
    ],
    theme: {
        extend: {
            colors: {
                primary: 'rgb(var(--rgb-primary) / <alpha-value>)',
                secondary: 'rgb(var(--rgb-secondary) / <alpha-value>)',
                border: 'rgb(var(--rgb-border) / <alpha-value>)',
                card: 'rgb(var(--rgb-card) / <alpha-value>)',
                background: 'rgb(var(--rgb-background) / <alpha-value>)',
                ivory: 'rgb(var(--rgb-ivory) / <alpha-value>)',
                surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
                surface2: 'rgb(var(--rgb-surface2) / <alpha-value>)',
                brand: '#1084fe',
                accent: '#ff6a00',
            },
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                display: ['"Inter Tight"', 'Inter', 'ui-sans-serif', 'sans-serif'],
                mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
            },
            screens: {
                tablet: '830px',
                desktop: '1440px',
            },
        },
    },
    future: { hoverOnlyWhenSupported: true },
};
