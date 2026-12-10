export async function readBoundedText(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
) {
  if (!body) return null;
  const reader = body.getReader();
  const buffer = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      if (size + result.value.byteLength > maxBytes) {
        await reader.cancel();
        return null;
      }
      buffer.set(result.value, size);
      size += result.value.byteLength;
    }
    if (!size) return null;
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(
      buffer.subarray(0, size),
    );
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
