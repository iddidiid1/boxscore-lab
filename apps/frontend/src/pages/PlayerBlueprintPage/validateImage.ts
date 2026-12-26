const fileLimit = 10 * 1024 * 1024;

function detectType(bytes: Uint8Array) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  const header = new TextDecoder().decode(bytes);
  if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP") return "image/webp";
  return undefined;
}

export async function validateImage(file: File) {
  if (!file.size) return "Choose a non-empty image.";
  if (file.size > fileLimit) return "Choose an image up to 10 MB.";

  const type = detectType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!type || (file.type && file.type !== "application/octet-stream" && file.type !== type)) {
    return "Choose a PNG, JPEG or WebP image with the correct file type.";
  }

  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
}
