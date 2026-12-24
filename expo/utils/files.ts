import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

/** En el teléfono: crea el archivo y abre el menú para guardarlo o enviarlo. */
export async function saveTextFile(name: string, content: string, mimeType: string) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

export async function savePdf(html: string, name: string) {
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: name });
}

export async function pickTextFile(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
  if (picked.canceled) return null;
  return new File(picked.assets[0].uri).text();
}
