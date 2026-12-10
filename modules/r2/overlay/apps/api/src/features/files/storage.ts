import { readBoundedText } from "../../lib/request-body";

export const maxFileBytes = 256 * 1024;

export function readTextFile(body: ReadableStream<Uint8Array> | null) {
  return readBoundedText(body, maxFileBytes);
}

export function ownerFiles(bucket: R2Bucket, ownerId: string) {
  const key = (id: string) => `users/${encodeURIComponent(ownerId)}/${id}`;
  return {
    async put(text: string) {
      const id = crypto.randomUUID();
      await bucket.put(key(id), text, {
        httpMetadata: { contentType: "text/plain; charset=utf-8" },
      });
      return id;
    },
    get: (id: string) => bucket.get(key(id)),
    remove: (id: string) => bucket.delete(key(id)),
  };
}
