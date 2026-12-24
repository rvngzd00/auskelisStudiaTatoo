// Reject oversized raster headers before asking a browser to allocate decoded pixels.
export function validateDimensions(w, h) {
  if (Math.min(w, h) < 32 || Math.max(w, h) > 8192 || w * h > 24000000)
    throw Error("dimensions");
}
export async function inspectHeader(file) {
  const view = new DataView(await file.slice(0, 262144).arrayBuffer());
  const byte = (i) => view.getUint8(i),
    word = (i) => view.getUint16(i);
  if (
    file.type === "image/png" &&
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a
  ) {
    return validateDimensions(view.getUint32(16), view.getUint32(20));
  }
  if (file.type === "image/jpeg" && word(0) === 0xffd8) {
    let offset = 2;
    while (offset + 9 <= view.byteLength && byte(offset) === 255) {
      if (byte(offset + 1) === 255) {
        offset++;
        continue;
      }
      const marker = byte(offset + 1);
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
        return validateDimensions(word(offset + 7), word(offset + 5));
      }
      if (marker === 218) break;
      offset += 2 + word(offset + 2);
    }
    // Long metadata blocks can push the frame marker beyond the prefix.
    return;
  }
  if (
    file.type === "image/webp" &&
    view.getUint32(0) === 0x52494646 &&
    view.getUint32(8) === 0x57454250
  ) {
    const kind = view.getUint32(12);
    if (kind === 0x56503858) {
      if (byte(20) & 2) throw Error("badFile");
      const u24 = (i) => view.getUint16(i, true) + byte(i + 2) * 65536;
      return validateDimensions(1 + u24(24), 1 + u24(27));
    }
    if (kind === 0x5650384c) {
      const size = view.getUint32(21, true);
      return validateDimensions(
        (size & 16383) + 1,
        ((size >>> 14) & 16383) + 1,
      );
    }
    if (kind === 0x56503820)
      return validateDimensions(
        view.getUint16(26, true) & 16383,
        view.getUint16(28, true) & 16383,
      );
  }
  throw Error("badFile");
}
