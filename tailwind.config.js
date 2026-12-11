/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#080c14",
          surface: "#0f172a",
          card: "rgba(15, 23, 42, 0.75)",
          border: "#1e293b",
          highlight: "#334155",
          cyan: "#00f0ff",
          emerald: "#00ff9d",
          amber: "#ffb800",
          crimson: "#ff3366",
          purple: "#a855f7",
          blue: "#3b82f6"
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Consolas', 'Monaco', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.25)',
        'glow-crimson': '0 0 20px rgba(255, 51, 102, 0.25)',
        'glow-emerald': '0 0 20px rgba(0, 255, 157, 0.25)',
        'glow-purple': '0 0 20px rgba(168, 85, 247, 0.25)',
      }
    },
  },
  plugins: [],
}
