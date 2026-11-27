/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["selector", '[data-theme="dark"]'],
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: {
        extend: {
            colors: {
                bg: "rgb(var(--bg-rgb) / <alpha-value>)",
                card: "rgb(var(--card-rgb) / <alpha-value>)",
                ink: "rgb(var(--text-rgb) / <alpha-value>)",
                muted: "rgb(var(--muted-rgb) / <alpha-value>)",
                line: "rgb(var(--border-rgb) / <alpha-value>)",
                fill: "rgb(var(--fill-rgb) / <alpha-value>)",
                accent: {
                    DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
                    soft: "var(--accent-soft)"
                },
                success: "rgb(var(--yes-rgb) / <alpha-value>)",
                danger: "rgb(var(--no-rgb) / <alpha-value>)",
                warn: "rgb(var(--warn-rgb) / <alpha-value>)"
            },
            borderRadius: {
                DEFAULT: "12px",
                md: "12px",
                lg: "16px",
                xl: "20px"
            },
            fontSize: {
                "2xs": "0.6875rem",
                xs: "0.75rem",
                sm: "0.875rem",
                base: "0.96875rem"
            },
            boxShadow: {
                card: "var(--shadow)",
                sheet: "0 -10px 40px rgba(16, 24, 40, 0.16)"
            },
            fontFamily: {
                sans: [
                    "-apple-system",
                    "BlinkMacSystemFont",
                    "'SF Pro Text'",
                    "'Segoe UI'",
                    "Inter",
                    "Roboto",
                    "'Helvetica Neue'",
                    "Arial",
                    "sans-serif"
                ]
            }
        }
    },
    plugins: []
};
