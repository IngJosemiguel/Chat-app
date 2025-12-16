const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// 🤖 Creamos el cerebro de la aplicación (la App)
const app = express();
// 🏛️ Creamos el edificio donde vive la app (el servidor)
const server = http.createServer(app);

const mult = require('multer');

// Middleware: Son como porteros que dejan pasar la información correcta.
app.use(cors()); // Deja que el navegador hable con el servidor
app.use(express.json()); // Entiende los mensajes en formato JSON

// 📂 Carpeta para guardar las fotos que sube la gente
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir); // Si no existe la carpeta, la creamos
}
app.use('/uploads', express.static(uploadsDir)); // Hacemos pública esta carpeta para ver las fotos

// 📦 Configuración para guardar archivos (con Multer)
const storage = mult.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads'); // Los guardamos en 'uploads'
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname); // Les ponemos nombre con la fecha para no confundirlos
    }
});

const upload = mult({ storage: storage });

// 📮 Buzón para subir archivos
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.'); // ¡Eh, no enviaste nada!
    }
    // Devolvemos la dirección de la foto para que el chat la muestre
    const fileUrl = `http://localhost:3001/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, filename: req.file.filename, mimetype: req.file.mimetype });
});

// 🔌 Configuración de Socket.io (El teléfono mágico)
const io = new Server(server, {
    cors: {
        origin: "*", // Aceptamos llamadas de cualquier lado por ahora
        methods: ["GET", "POST"]
    }
});

// 📞 Cuando alguien llama (se conecta)
io.on('connection', (socket) => {
    console.log(`User Connected: ${socket.id}`); // ¡Alguien entró!

    // 🚪 Cuando alguien quiere entrar a un cuarto
    socket.on('join_room', (data) => {
        socket.join(data); // Lo metemos al cuarto
        console.log(`User with ID: ${socket.id} joined room: ${data}`);
    });

    // 📨 Cuando alguien envía un mensaje
    socket.on('send_message', (data) => {
        // Se lo reenviamos a todos los que están en el mismo cuarto
        socket.to(data.room).emit('receive_message', data);
    });

    // ✍️ Cuando alguien está escribiendo
    socket.on('typing', (data) => {
        // Le avisamos a los demás del cuarto
        socket.to(data.room).emit('display_typing', data);
    });

    // 👋 Cuando alguien cuelga (se desconecta)
    socket.on('disconnect', () => {
        console.log("User Disconnected", socket.id); // ¡Adiós!
    });
});

// Una prueba para ver si el servidor funciona
app.get('/', (req, res) => {
    res.send('Chat App Backend Running');
});

const PORT = 3001; // El número de puerta del servidor

// 🚀 ¡Encendemos el servidor!
server.listen(PORT, () => {
    console.log(`SERVER RUNNING ON PORT ${PORT}`);
});
