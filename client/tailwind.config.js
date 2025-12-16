/** @type {import('tailwindcss').Config} */
export default {
    // 🕵️‍♀️ Aquí le decimos dónde buscar nuestros archivos para maquillarlos.
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            // 🎨 Aquí inventamos colores nuevos que no existen por defecto.
            colors: {
                dark: {
                    900: '#1a1a1a', // Un negro muy oscuro
                    800: '#2d2d2d', // Un gris oscuro
                    700: '#3d3d3d', // Un gris no tan oscuro
                }
            }
        },
    },
    plugins: [], // 🔌 Aquí enchufamos herramientas extra si las necesitamos.
}
