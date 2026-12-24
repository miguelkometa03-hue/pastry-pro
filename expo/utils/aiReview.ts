export const DEFAULT_AI_MODEL = "gemini-3.8-flash";

export async function reviewWithAi(key: string, model: string, prompt: string, image?: { base64: string; mimeType: string }): Promise<string> {
  const parts: object[] = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.mimeType, data: image.base64 } });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts }] }),
  });
  if (!response.ok) {
    const detail: string = await response.json().then((d) => d?.error?.message ?? "").catch(() => "");
    const extra = detail ? `\n\nGoogle dice: ${detail.slice(0, 200)}` : "";
    if (response.status === 429) throw new Error("Llegaste al límite de consultas. Espera un rato." + extra);
    if (response.status === 404) throw new Error("Ese modelo ya no existe. Cambia el nombre del modelo." + extra);
    if ([400, 401, 403].includes(response.status)) throw new Error("Google rechazó la consulta. Revisa la clave." + extra);
    throw new Error(`El servicio respondió con error ${response.status}.` + extra);
  }
  const data = await response.json();
  const text: string = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
  if (!text) throw new Error("La IA no devolvió una respuesta.");
  return text;
}
