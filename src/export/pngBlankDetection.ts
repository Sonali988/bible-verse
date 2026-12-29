/** Detects the all-white PNG html-to-image produces when capture sees no painted content. */
export function sampledBitmapIsBlank(bitmap: ImageBitmap): boolean {
  const sampleW = Math.min(96, bitmap.width);
  const sampleH = Math.min(54, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(bitmap, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
  let whiteish = 0;
  const pixels = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i]! > 248 && data[i + 1]! > 248 && data[i + 2]! > 248) {
      whiteish++;
    }
  }
  return pixels > 0 && whiteish / pixels > 0.98;
}

export async function isMostlyBlankWhitePng(blob: Blob): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      return sampledBitmapIsBlank(bitmap);
    } finally {
      bitmap.close();
    }
  } catch {
    return false;
  }
}