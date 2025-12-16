import Chat from './components/Chat';

// 🏠 Esta es la casa principal de nuestra aplicación.
function App() {
    return (
        // 🎨 Aquí le ponemos un fondo oscuro para que se vea bonito y moderno.
        <div className="bg-dark-900 min-h-screen text-white font-sans antialiased overflow-hidden">
            {/* 💬 Aquí ponemos el chat para que aparezca en la pantalla */}
            <Chat />
        </div>
    );
}

export default App;
