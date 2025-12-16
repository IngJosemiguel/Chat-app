import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { Send, Paperclip, MoreVertical, Search, Phone, Video, Smile, Mic, X, Lock, Settings, LogOut, User, Copy, Trash2, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import EmojiPicker from 'emoji-picker-react';
import ProfileModal from './ProfileModal';
import CryptoJS from 'crypto-js';
import { motion, AnimatePresence } from 'framer-motion';

// 🎵 Aquí ponemos el sonido que hace "¡Ting!" cuando llega un mensaje.
// Es como el timbre de una casa.
const NOTIFICATION_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3";

// 🔌 Aquí nos conectamos al servidor. Es como enchufar el teléfono a la pared para tener línea.
const socket = io.connect("http://localhost:3001");

const Chat = () => {
  // 📦 Aquí guardamos cosas importantes en cajitas (estados):
  const [username, setUsername] = useState(""); // Tu nombre
  const [room, setRoom] = useState(""); // El nombre de la sala (o grupo)
  const [secretKey, setSecretKey] = useState(""); // La llave secreta para que nadie nos espíe
  const [showChat, setShowChat] = useState(false); // ¿Ya entramos al chat o seguimos en la puerta?
  const [currentMessage, setCurrentMessage] = useState(""); // Lo que estás escribiendo ahora mismo
  const [messageList, setMessageList] = useState([]); // La lista de todos los mensajes que se han enviado
  const [file, setFile] = useState(null); // Si vas a enviar una foto o archivo
  const [showEmoji, setShowEmoji] = useState(false); // ¿Quieres ver las caritas felices?
  const [showProfileModal, setShowProfileModal] = useState(false); // ¿Quieres cambiar tu foto de perfil?
  const [showSettings, setShowSettings] = useState(false); // El menú de ruedita
  const [showChatMenu, setShowChatMenu] = useState(false); // El menú de 3 puntitos
  const [currentTypingUser, setCurrentTypingUser] = useState(""); // ¿Quién está escribiendo?

  // 👤 Aquí guardamos quién eres tú: tu nombre, tu historia y tu foto.
  const [userProfile, setUserProfile] = useState({
    name: "",
    bio: "Hey there! I am using Chat App.",
    avatarUrl: ""
  });

  // 👇 Esto es para que el chat siempre baje solito al último mensaje.
  const messagesEndRef = useRef(null);
  // ⏱️ Un relojito para saber cuándo dejar de decir que estás escribiendo.
  const typingTimeoutRef = useRef(null);
  // 🔊 El aparatito para reproducir el sonido.
  const audioRef = useRef(new Audio(NOTIFICATION_SOUND_URL));

  // 🚪 Función para entrar al cuarto de chat.
  const joinRoom = () => {
    // Si tienes nombre, cuarto y llave... ¡Pasa adelante!
    if (username !== "" && room !== "" && secretKey !== "") {
      setUserProfile(prev => ({ ...prev, name: username }));
      socket.emit("join_room", room); // Le gritamos al servidor: "¡Oye, ya llegué al cuarto!"
      setShowChat(true); // Abrimos la puerta (cambiamos de pantalla)
    } else {
      alert("Please enter a username, room ID, and a secret key."); // ¡Alto! Te falta algo.
    }
  };

  // 👋 Función para irte y cerrar todo.
  const logout = () => {
    setShowChat(false); // Cerramos la puerta
    setUsername(""); // Borramos tu nombre
    setRoom(""); // Olvidamos el cuarto
    setSecretKey(""); // Tiramos la llave
    setMessageList([]); // Borramos los mensajes
    setShowSettings(false); // Cerramos el menú
  };

  // 🚶 Función para salir solo del cuarto pero quedarte cerca.
  const leaveRoom = () => {
    setShowChat(false);
    setRoom("");
    setSecretKey("");
    setMessageList([]);
    setShowChatMenu(false);
  };

  // 🧹 Función para limpiar la pizarra (borrar mensajes de tu vista).
  const clearChat = () => {
    if (window.confirm("¿Seguro que quieres vaciar el chat?")) { // ¿De verdad de verdad?
      setMessageList([]);
      setShowChatMenu(false);
    }
  };

  // 📋 Función para copiar el nombre del cuarto y dárselo a un amigo.
  const copyRoomId = () => {
    navigator.clipboard.writeText(room);
    alert("ID de sala copiado al portapapeles: " + room);
    setShowChatMenu(false);
  };

  // 📸 Cuando cambias tu foto, aquí la actualizamos.
  const handleProfileSave = (updatedProfile) => {
    setUserProfile(updatedProfile);
    setUsername(updatedProfile.name);
  };

  // 🔒 Aquí convertimos tu mensaje en un código secreto.
  // Es como escribir en idioma alienígena para que solo tú y tu amigo entiendan.
  const encryptMessage = (message) => {
    return CryptoJS.AES.encrypt(message, secretKey).toString();
  };

  // 🔓 Aquí traducimos el idioma alienígena a español de nuevo.
  const decryptMessage = (encryptedMessage) => {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedMessage, secretKey);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      if (!decrypted) return "🔒 Cannot decrypt message (Wrong Key)"; // ¡Ups! Llave equivocada.
      return decrypted;
    } catch (e) {
      return "🔒 Error decrypting message"; // Algo salió mal.
    }
  };

  // 🚀 ¡ENVIAR! Aquí mandamos el mensaje al espacio (al servidor).
  const sendMessage = async () => {
    if (currentMessage !== "" || file) {
      let fileData = null;
      setShowEmoji(false);

      // Si hay un archivo (foto), primero lo subimos a la nube.
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        try {
          const response = await fetch("http://localhost:3001/upload", {
            method: "POST",
            body: formData,
          });
          const data = await response.json();
          fileData = {
            url: data.url,
            filename: data.filename,
            type: data.mimetype.startsWith("image/") ? "image" : "file" // ¿Es foto o documento?
          };
        } catch (error) {
          console.error("Upload failed", error);
        }
      }

      // Encriptamos el mensaje (lo ponemos secreto)
      const encryptedContent = encryptMessage(currentMessage);

      // Preparamos el paquetito para enviar
      const messageData = {
        room: room,
        author: userProfile.name,
        avatar: userProfile.avatarUrl,
        message: encryptedContent, // Mandamos el secreto
        file: fileData,
        time: new Date(Date.now()).getHours() + ":" + new Date(Date.now()).getMinutes(), // La hora
      };

      // ¡Fiuuu! Se va al servidor.
      await socket.emit("send_message", messageData);

      // Lo guardamos en nuestra pizarrita también para verlo nosotros.
      const localData = { ...messageData, message: currentMessage };
      setMessageList((list) => [...list, localData]);

      setCurrentMessage(""); // Limpiamos la cajita de escribir
      setFile(null); // Quitamos el archivo
    }
  };

  // 😀 Cuando haces clic en una carita feliz.
  const onEmojiClick = (emojiObject) => {
    setCurrentMessage((prev) => prev + emojiObject.emoji);
  };

  // ✍️ Cuando estás tecleando...
  const handleTyping = (e) => {
    setCurrentMessage(e.target.value);

    // Avisamos a todos: "¡Oigan, estoy escribiendo algo!"
    socket.emit("typing", { room, user: userProfile.name });

    // Si dejas de escribir por 2 segundos, cancelamos el aviso.
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", { room, user: "" }); // "Ya no estoy escribiendo"
    }, 2000);
  };

  // 👂 Aquí paramos la oreja para escuchar cosas del servidor.
  useEffect(() => {
    socket.on("receive_message", (data) => {
      // Llegó un mensaje secreto, hay que traducirlo.
      const decryptedContent = decryptMessage(data.message);
      const decryptedData = { ...data, message: decryptedContent };
      setMessageList((list) => [...list, decryptedData]); // Lo ponemos en la lista

      // ¡Ting! Sonido de mensaje nuevo.
      audioRef.current.play().catch(e => console.log("Audio play blocked", e));
    });

    socket.on("display_typing", (data) => {
      // Alguien está escribiendo... ¿Quién será?
      if (data.user && data.user !== userProfile.name) {
        setCurrentTypingUser(data.user);
      } else {
        setCurrentTypingUser(""); // Ya nadie escribe.
      }
    });

    return () => {
      socket.off("receive_message");
      socket.off("display_typing");
    }
  }, [socket, secretKey, userProfile.name]);

  // 👇 Cada vez que llega un mensaje, bajamos la pantalla para verlo.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageList, currentTypingUser]);

  // ⌨️ Si presionas "Enter", se envía el mensaje.
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  }

  // 🛑 Si no has entrado al chat, te mostramos la pantalla de "Login".
  if (!showChat) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
        <div className="bg-gray-800 p-8 rounded-xl shadow-2xl w-96 border border-gray-700">
          <h3 className="text-3xl font-bold mb-6 text-center text-blue-500">Secure Chat</h3>
          <input
            type="text"
            placeholder="Username..."
            className="w-full p-3 mb-4 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition border border-gray-600"
            onChange={(event) => setUsername(event.target.value)}
          />
          <input
            type="text"
            placeholder="Room ID..."
            className="w-full p-3 mb-4 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition border border-gray-600"
            onChange={(event) => setRoom(event.target.value)}
          />
          <div className="relative mb-6">
            <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="password"
              placeholder="Secret Key (E2EE)"
              className="w-full p-3 pl-10 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition border border-gray-600 border-l-4 border-l-green-500"
              onChange={(event) => setSecretKey(event.target.value)}
            />
          </div>

          <button
            onClick={joinRoom}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold p-3 rounded-lg transition-transform transform active:scale-95 flex items-center justify-center gap-2"
          >
            <Lock size={18} />
            Join Encrypted Room
          </button>
        </div>
      </div>
    );
  }

  // 🎨 Aquí dibujamos toda la pantalla del chat.
  return (
    <div className="flex h-screen bg-[#111b21] overflow-hidden">
      {/* Esta es la ventanita para editar tu perfil */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userProfile={userProfile}
        onSave={handleProfileSave}
      />

      {/* 👈 Barra lateral (Lista de amigos/grupos) */}
      <div className="w-[30%] border-r border-gray-800 bg-[#111b21] hidden md:flex flex-col">
        {/* Encabezado de la barra lateral */}
        <div className="h-16 bg-[#202c33] flex items-center justify-between px-4 border-b border-gray-800">
          {/* Tu foto de perfil chiquita */}
          <div
            className="w-10 h-10 rounded-full bg-gray-500 flex items-center justify-center text-xl font-bold overflow-hidden border border-gray-600"
          >
            {userProfile.avatarUrl ? (
              <img src={userProfile.avatarUrl} alt="Me" className="w-full h-full object-cover" />
            ) : (
              userProfile.name[0]?.toUpperCase()
            )}
          </div>

          {/* Botón de Ajustes */}
          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 text-gray-400 hover:text-white hover:bg-gray-800 px-3 py-2 rounded-lg transition"
            >
              <Settings size={20} />
              <span className="text-sm font-medium">Ajustes</span>
            </button>

            {/* El menú que se abre al tocar Ajustes */}
            {showSettings && (
              <div className="absolute right-0 top-12 bg-[#2a3942] rounded-lg shadow-xl py-2 w-48 z-50 border border-gray-700 animate-in fade-in slide-in-from-top-2">
                <button
                  onClick={() => { setShowProfileModal(true); setShowSettings(false); }}
                  className="w-full text-left px-4 py-3 text-gray-200 hover:bg-[#111b21] flex items-center gap-3 transition"
                >
                  <User size={18} />
                  Editar Perfil
                </button>
                <button
                  onClick={logout}
                  className="w-full text-left px-4 py-3 text-red-400 hover:bg-[#111b21] flex items-center gap-3 transition"
                >
                  <LogOut size={18} />
                  Cerrar Sesión
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Barra de búsqueda (de mentirita por ahora) */}
        <div className="p-2">
          <div className="bg-[#202c33] rounded-lg flex items-center px-3 py-1.5">
            <Search size={18} className="text-gray-400 mr-3" />
            <input type="text" placeholder="Search or start new chat" className="bg-transparent w-full text-sm text-gray-300 focus:outline-none p-1" />
          </div>
        </div>

        {/* Lista de chats simulados */}
        <div className="flex-1 overflow-y-auto">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center p-3 hover:bg-[#202c33] cursor-pointer transition">
              <div className="w-12 h-12 rounded-full bg-gray-700 mr-4"></div>
              <div className="flex-1 border-b border-gray-800 pb-3">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-100 font-medium">Encrypted Group {i}</span>
                  <span className="text-xs text-gray-500">12:00</span>
                </div>
                <p className="text-sm text-gray-500 truncate flex items-center gap-1">
                  <Lock size={12} className="text-green-500" />
                  Message encrypted
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 👉 Área principal del chat */}
      <div className="flex-1 flex flex-col bg-[#0b141a] relative">
        {/* Encabezado del chat */}
        <div className="h-16 bg-[#202c33] flex items-center justify-between px-4 border-b border-gray-800">
          <div className="flex items-center cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center mr-3 font-bold text-white">
              {room[0]}
            </div>
            <div>
              <span className="text-gray-100 font-medium block flex items-center gap-2">
                Room: {room}
                <Lock size={14} className="text-green-500" />
              </span>
              <span className="text-xs text-gray-400">
                {/* Aquí mostramos si alguien escribe */}
                {currentTypingUser ? (
                  <span className="text-[#00a884] font-bold animate-pulse">
                    {currentTypingUser} está escribiendo...
                  </span>
                ) : (
                  "End-to-End Encrypted"
                )}
              </span>
            </div>
          </div>
          <div className="flex gap-6 text-gray-400 items-center">
            {/* Íconos de llamada (adornos) */}
            <Video size={20} className="cursor-pointer hover:text-white hidden md:block" />
            <Phone size={20} className="cursor-pointer hover:text-white hidden md:block" />
            <Search size={20} className="cursor-pointer hover:text-white hidden md:block" />

            {/* Menú de los 3 puntitos */}
            <div className="relative">
              <button onClick={() => setShowChatMenu(!showChatMenu)}>
                <MoreVertical size={20} className="cursor-pointer hover:text-white" />
              </button>
              {showChatMenu && (
                <div className="absolute right-0 top-10 bg-[#2a3942] rounded-lg shadow-xl py-2 w-48 z-50 border border-gray-700 animate-in fade-in slide-in-from-top-2">
                  <button
                    onClick={copyRoomId}
                    className="w-full text-left px-4 py-3 text-gray-200 hover:bg-[#111b21] flex items-center gap-3 transition"
                  >
                    <Copy size={16} />
                    Copiar ID
                  </button>
                  <button
                    onClick={clearChat}
                    className="w-full text-left px-4 py-3 text-gray-200 hover:bg-[#111b21] flex items-center gap-3 transition"
                  >
                    <Trash2 size={16} />
                    Vaciar Chat
                  </button>
                  <button
                    onClick={leaveRoom}
                    className="w-full text-left px-4 py-3 text-red-400 hover:bg-[#111b21] flex items-center gap-3 transition border-t border-gray-700"
                  >
                    <ArrowLeft size={16} />
                    Salir del Grupo
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 💬 Aquí van los mensajes */}
        <div className="flex-1 overflow-y-auto p-4 md:p-10 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat bg-opacity-5">
          <div className="flex flex-col space-y-2">
            {/* Aviso de seguridad amarillo */}
            <div className="flex justify-center mb-4">
              <div className="bg-[#1f2c33] text-[#ffd279] text-xs px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-2">
                <Lock size={12} />
                Messages are end-to-end encrypted. No one outside of this chat, not even the server owner, can read them.
              </div>
            </div>

            {/* Lista de burbujas de mensaje */}
            <AnimatePresence>
              {messageList.map((msg, index) => {
                const isMe = msg.author === userProfile.name; // ¿Fui yo?
                return (
                  <motion.div
                    key={index}
                    // Animación suave al aparecer
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-1`}
                  >
                    <div className={`max-w-[80%] md:max-w-[45%] rounded-lg p-2 relative shadow-sm ${isMe ? 'bg-[#005c4b] text-white rounded-tr-none' : 'bg-[#202c33] text-gray-100 rounded-tl-none'}`}>
                      {/* Nombre del autor si no soy yo */}
                      {!isMe && <p className="text-xs font-bold text-blue-400 mb-1">{msg.author}</p>}

                      {/* Si es una imagen */}
                      {msg.file && msg.file.type === 'image' && (
                        <img src={msg.file.url} alt="attachment" className="rounded-lg mb-2 max-h-60 object-cover cursor-pointer hover:opacity-90" />
                      )}
                      {/* Si es un archivo */}
                      {msg.file && msg.file.type === 'file' && (
                        <a href={msg.file.url} target="_blank" rel="noopener noreferrer" className="flex items-center bg-black/20 p-2 rounded mb-2 hover:bg-black/30">
                          <Paperclip size={16} className="mr-2" />
                          <span className="truncate text-sm">{msg.file.filename}</span>
                        </a>
                      )}

                      {/* El texto del mensaje */}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                      {/* La hora */}
                      <div className="text-[10px] text-right opacity-60 mt-1 flex justify-end items-center gap-1">
                        {msg.time}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Ventanita de Emojis */}
        {showEmoji && (
          <div className="absolute bottom-16 left-4 z-50">
            <EmojiPicker onEmojiClick={onEmojiClick} theme="dark" width={300} height={400} />
          </div>
        )}

        {/* ⌨️ Donde escribes el mensaje */}
        <div className="bg-[#202c33] px-4 py-2 flex items-center gap-4">
          <div className="flex text-gray-400 gap-4">
            <button onClick={() => setShowEmoji(!showEmoji)}>
              {showEmoji ? <X size={24} className="hover:text-white" /> : <Smile size={24} className="hover:text-white" />}
            </button>
            <label htmlFor="file-upload" className="cursor-pointer hover:text-white transition">
              <Paperclip size={24} className={file ? "text-blue-500" : ""} />
            </label>
            <input
              id="file-upload"
              type="file"
              className="hidden"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>
          <div className="flex-1">
            <input
              type="text"
              placeholder="Type a message"
              className="w-full bg-[#2a3942] rounded-lg px-4 py-2 text-gray-100 focus:outline-none placeholder-gray-500"
              value={currentMessage}
              onChange={handleTyping}
              onKeyPress={handleKeyPress}
              onFocus={() => setShowEmoji(false)}
            />
          </div>
          {/* Botón de enviar (o micrófono si no escribes nada) */}
          {currentMessage || file ? (
            <button onClick={sendMessage} className="text-gray-400 hover:text-white">
              <Send size={24} />
            </button>
          ) : (
            <Mic size={24} className="text-gray-400 cursor-pointer hover:text-white" />
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
