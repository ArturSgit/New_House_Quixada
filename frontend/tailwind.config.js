/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: {
    bg: '#0F172A', surface: '#1E293B', line: '#334155',
    primary: '#2563EB', ok: '#10B981', warn: '#F59E0B', danger: '#F43F5E',
  } } },
  plugins: [],
};
