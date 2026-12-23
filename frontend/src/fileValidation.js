const TYPE_EXTENSIONS = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
}

function bytesStartWith(bytes, signature) {
  return signature.every((value, index) => bytes[index] === value)
}

export async function validateUploadFile(file, { maxBytes, allowedTypes }) {
  if (!file) return "Select a file to upload."
  if (!file.size) return "The selected file is empty."
  if (file.size > maxBytes) {
    return `The file must be ${Math.round(maxBytes / (1024 * 1024))} MB or smaller.`
  }
  if (!allowedTypes.includes(file.type)) {
    return "The selected file type is not allowed."
  }

  const extension = file.name.split(".").pop()?.toLowerCase()
  if (!TYPE_EXTENSIONS[file.type]?.includes(extension)) {
    return "The file extension does not match its actual file type."
  }

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  let signatureValid = false

  if (file.type === "application/pdf") {
    const tail = new TextDecoder().decode(
      await file.slice(Math.max(0, file.size - 2048)).arrayBuffer()
    )
    signatureValid = new TextDecoder().decode(header.slice(0, 5)) === "%PDF-" && tail.includes("%%EOF")
  } else if (file.type === "image/jpeg") {
    signatureValid = bytesStartWith(header, [0xff, 0xd8, 0xff])
  } else if (file.type === "image/png") {
    signatureValid = bytesStartWith(header, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  } else if (file.type === "image/webp") {
    signatureValid =
      new TextDecoder().decode(header.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(header.slice(8, 12)) === "WEBP"
  }

  if (!signatureValid) return "The file content does not match its selected file type."

  if (file.type.startsWith("image/") && typeof createImageBitmap === "function") {
    let bitmap
    try {
      bitmap = await createImageBitmap(file)
      if (bitmap.width * bitmap.height > 25_000_000) {
        return "The image dimensions are too large. Choose a smaller image."
      }
    } catch {
      return "The selected image could not be opened. Choose a valid image file."
    } finally {
      bitmap?.close()
    }
  }

  return ""
}
