import React, { useState, useRef } from 'react';
import { X, Camera, Save, User, FileText, ZoomIn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../utils/canvasUtils';

// 🖼️ Esta es la ventanita mágica para cambiar tu foto y nombre.
const ProfileModal = ({ isOpen, onClose, userProfile, onSave }) => {
    // 📦 Cajitas para guardar tus datos mientras los escribes
    const [name, setName] = useState(userProfile.name); // Tu nombre
    const [bio, setBio] = useState(userProfile.bio); // Tu historia
    const [avatarUrl, setAvatarUrl] = useState(userProfile.avatarUrl); // Tu foto actual
    const [isUploading, setIsUploading] = useState(false); // ¿Se está subiendo la foto?

    // ✂️ Cajitas para cuando recortas la foto
    const [imageSrc, setImageSrc] = useState(null); // La foto nueva sin recortar
    const [crop, setCrop] = useState({ x: 0, y: 0 }); // Dónde está el recorte
    const [zoom, setZoom] = useState(1); // ¿Qué tan cerca vemos la foto?
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null); // Los pedacitos exactos de la foto

    const fileInputRef = useRef(null);

    // 📂 Cuando eliges una foto de tu computadora...
    const handleFileChange = async (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            // 👓 Leemos la foto para poder mostrarla en la pantalla
            const reader = new FileReader();
            reader.addEventListener('load', () => setImageSrc(reader.result));
            reader.readAsDataURL(file);
        }
    };

    // 📏 Cuando terminas de ajustar el cuadrito de recorte
    const onCropComplete = (croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    };

    // 🚀 Subir la foto recortada a la nube
    const uploadCroppedImage = async () => {
        try {
            setIsUploading(true); // ¡Empezamos a subir!
            // 🎨 Usamos magia para recortar la imagen 'canvas'
            const croppedImageBlob = await getCroppedImg(imageSrc, croppedAreaPixels);

            const formData = new FormData();
            formData.append("file", croppedImageBlob, "avatar.jpg");

            // 📨 Enviamos la foto al servidor
            const response = await fetch("http://localhost:3001/upload", {
                method: "POST",
                body: formData,
            });
            const data = await response.json();
            return data.url; // ¡El servidor nos devuelve la dirección de la foto nueva!
        } catch (e) {
            console.error(e); // ¡Ups! Algo falló.
            return null;
        } finally {
            setIsUploading(false); // Terminamos de subir
        }
    };

    // 💾 Botón de GUARDAR
    const handleSave = async () => {
        let finalAvatarUrl = avatarUrl; // Por defecto usamos la que ya tenías

        // Si elegiste una foto nueva, la subimos primero
        if (imageSrc) {
            const url = await uploadCroppedImage();
            if (url) finalAvatarUrl = url;
        }

        // Le avisamos a la App que cambiaste tus datos
        onSave({ name, bio, avatarUrl: finalAvatarUrl });
        onClose(); // Cerramos la ventanita
        // Limpiamos el editor de fotos
        setImageSrc(null);
    };

    // ❌ Botón de CERRAR (si te arrepientes)
    const handleClose = () => {
        setImageSrc(null);
        onClose();
    }

    // Si la ventanita no debe estar abierta, no mostramos nada.
    if (!isOpen) return null;

    return (
        // ✨ AnimatePresence hace que la ventana aparezca y desaparezca suavemente
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-[#2a3942] w-[450px] rounded-xl shadow-2xl overflow-hidden border border-gray-700"
                >
                    {/* Encabezado: Donde dice "Profile Settings" */}
                    <div className="bg-[#202c33] p-4 flex justify-between items-center border-b border-gray-700">
                        <h2 className="text-white text-lg font-semibold">Profile Settings</h2>
                        <button onClick={handleClose} className="text-gray-400 hover:text-white">
                            <X size={24} />
                        </button>
                    </div>

                    <div className="p-8 flex flex-col items-center">

                        {/* ✂️ Si estás editando foto, mostramos el recortador */}
                        {imageSrc ? (
                            <div className="w-full h-64 relative mb-4 bg-black rounded-lg overflow-hidden">
                                <Cropper
                                    image={imageSrc}
                                    crop={crop}
                                    zoom={zoom}
                                    aspect={1}
                                    onCropChange={setCrop}
                                    onCropComplete={onCropComplete}
                                    onZoomChange={setZoom}
                                    cropShape="round"
                                />
                            </div>
                        ) : (
                            // 🖼️ Si no, mostramos tu foto actual
                            <div className="relative group mb-8">
                                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#00a884] shadow-lg bg-gray-600">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-gray-300">
                                            {name[0]?.toUpperCase()}
                                        </div>
                                    )}
                                </div>
                                {/* 📷 Botón invisible encima de la foto para cambiarla */}
                                <button
                                    onClick={() => fileInputRef.current.click()}
                                    className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
                                >
                                    <Camera className="text-white" size={32} />
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                />
                            </div>
                        )}

                        {/* 🔍 Controles de Zoom (solo aparecen si estás recortando) */}
                        {imageSrc && (
                            <div className="w-full flex items-center gap-2 mb-6">
                                <ZoomIn size={20} className="text-gray-400" />
                                <input
                                    type="range"
                                    value={zoom}
                                    min={1}
                                    max={3}
                                    step={0.1}
                                    aria-labelledby="Zoom"
                                    onChange={(e) => setZoom(e.target.value)}
                                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer range-sm"
                                />
                            </div>
                        )}


                        {/* 📝 Campos de texto (se esconden cuando recortas para que no estorben) */}
                        {!imageSrc && (
                            <div className="w-full space-y-6">
                                <div className="space-y-2">
                                    <label className="flex items-center text-[#00a884] text-sm font-medium gap-2">
                                        <User size={16} />
                                        Your Name
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full bg-[#202c33] text-gray-100 p-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00a884] transition"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="flex items-center text-[#00a884] text-sm font-medium gap-2">
                                        <FileText size={16} />
                                        About (Bio)
                                    </label>
                                    <textarea
                                        rows="3"
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                        className="w-full bg-[#202c33] text-gray-100 p-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00a884] transition resize-none"
                                    />
                                </div>
                            </div>
                        )}

                        {/* ✅ Botón grande para Guardar */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleSave}
                            disabled={isUploading}
                            className="mt-8 w-full bg-[#00a884] hover:bg-[#008f6f] text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 shadow-lg transition-colors disabled:opacity-50"
                        >
                            {isUploading ? (
                                <span className="animate-pulse">Processing...</span>
                            ) : (
                                <>
                                    <Save size={20} />
                                    {imageSrc ? 'Save & Upload Avatar' : 'Save Changes'}
                                </>
                            )}
                        </motion.button>

                        {/* Botón para cancelar la edición de foto */}
                        {imageSrc && (
                            <button onClick={() => setImageSrc(null)} className="mt-4 text-red-400 text-sm hover:underline">
                                Cancel Upload
                            </button>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default ProfileModal;
