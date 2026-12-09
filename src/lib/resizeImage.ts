/** Shrinks a photo to at most 1600px and re-encodes it as JPEG, so uploads are small and fast. Browser only. */
export async function resizeImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
  if (!blob) throw new Error("Could not process that photo.");
  return blob;
}

/** Uploads one prepared photo and returns the address it is served from. */
export async function uploadPhoto(blob: Blob, scope?: "request"): Promise<string> {
  const res = await fetch(`/api/uploads${scope ? `?scope=${scope}` : ""}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
  const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !data?.url) throw new Error(data?.error ?? "Upload failed.");
  return data.url;
}

/** Uploads an ID, logbook or bill of lading to private storage (photos are shrunk first) and returns its id. */
export async function uploadDocument(file: File): Promise<string> {
  const pdf = file.type === "application/pdf";
  const body = pdf ? file : await resizeImage(file);
  const res = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": pdf ? "application/pdf" : "image/jpeg" }, body });
  const data = (await res.json().catch(() => null)) as { id?: string; error?: string } | null;
  if (!res.ok || !data?.id) throw new Error(data?.error ?? "Upload failed.");
  return data.id;
}
