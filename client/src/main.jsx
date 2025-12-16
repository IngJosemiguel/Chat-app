import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// 🌱 Aquí es donde nace nuestra aplicación.
// Buscamos un lugar en el HTML llamado 'root' (raíz) y ahí plantamos nuestra App.
ReactDOM.createRoot(document.getElementById('root')).render(
    // 🛡️ StrictMode es un guardián que nos ayuda a encontrar errores mientras construimos.
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)
