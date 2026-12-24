import { loadScript } from "@/utils/webScript";

export async function readImageText(uri: string): Promise<string> {
  await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
  const worker = await (window as any).Tesseract.createWorker("spa");
  try {
    const { data } = await worker.recognize(uri);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
