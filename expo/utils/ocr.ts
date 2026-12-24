import TextRecognition from "@react-native-ml-kit/text-recognition";

import { joinRows } from "@/utils/recipeParser";

/** Lee el texto de una foto en el mismo teléfono (ML Kit). */
export async function readImageText(uri: string): Promise<string> {
  const result = await TextRecognition.recognize(uri);
  return joinRows(
    result.blocks.flatMap((b) =>
      b.lines.map((l) => ({
        text: l.text,
        x: l.frame?.left ?? 0,
        y: l.frame?.top ?? 0,
        h: l.frame?.height ?? 0,
      }))
    )
  );
}
