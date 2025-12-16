// 🖼️ Crea una imagen invisible para trabajar con ella
export const createImage = (url) =>
    new Promise((resolve, reject) => {
        const image = new Image()
        image.addEventListener('load', () => resolve(image)) // ¡Listo, ya cargó!
        image.addEventListener('error', (error) => reject(error)) // ¡Oh no, falló!
        image.setAttribute('crossOrigin', 'anonymous') // Permiso para usar fotos de otros sitios
        image.src = url
    })

// 📐 Convierte grados (como en la escuela) a radianes (matemáticas difíciles)
export function getRadianAngle(degreeValue) {
    return (degreeValue * Math.PI) / 180
}

/**
 * 📦 Calcula de qué tamaño debe ser la caja si giras la imagen.
 */
export function rotateSize(width, height, rotation) {
    const rotRad = getRadianAngle(rotation)

    return {
        width:
            Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
        height:
            Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
    }
}

/**
 * ✂️ Esta es la función principal que RECORTA la imagen
 * Es como tomar unas tijeras virtuales.
 */
export default async function getCroppedImg(
    imageSrc, // La foto original
    pixelCrop, // Dónde cortar
    rotation = 0, // Si está girada
    flip = { horizontal: false, vertical: false } // Si está volteada
) {
    const image = await createImage(imageSrc)
    const canvas = document.createElement('canvas') // Un lienzo en blanco
    const ctx = canvas.getContext('2d')

    if (!ctx) {
        return null
    }

    const rotRad = getRadianAngle(rotation)

    // Calculamos el tamaño de la caja girada
    const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
        image.width,
        image.height,
        rotation
    )

    // Preparamos el lienzo del tamaño correcto
    canvas.width = bBoxWidth
    canvas.height = bBoxHeight

    // Movemos el lienzo al centro para poder girar la imagen cómodamente
    ctx.translate(bBoxWidth / 2, bBoxHeight / 2)
    ctx.rotate(rotRad)
    ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1)
    ctx.translate(-image.width / 2, -image.height / 2)

    // Dibujamos la imagen original en el lienzo
    ctx.drawImage(image, 0, 0)

    // Extraemos solo el pedacito que queremos
    const data = ctx.getImageData(
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height
    )

    // Ajustamos el lienzo al tamaño del recorte final
    canvas.width = pixelCrop.width
    canvas.height = pixelCrop.height

    // Pegamos el pedacito recortado en el lienzo limpio
    ctx.putImageData(data, 0, 0)

    // 📤 Devolvemos la imagen recortada como un archivo real (blob)
    return new Promise((resolve, reject) => {
        canvas.toBlob((file) => {
            if (file) {
                resolve(file)
            } else {
                reject(new Error("Canvas is empty"));
            }
        }, 'image/jpeg')
    })
}
