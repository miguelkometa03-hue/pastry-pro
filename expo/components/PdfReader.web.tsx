import { useEffect } from "react";

import { PDFJS, PDFJS_WORKER } from "@/utils/pdfjs";
import { loadScript } from "@/utils/webScript";

interface Props {
  uri: string;
  onText: (text: string) => void;
  onError: () => void;
}

export default function PdfReader({ uri, onText, onError }: Props) {
  useEffect(() => {
    (async () => {
      await loadScript(PDFJS);
      const lib = (window as any).pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      const data = await (await fetch(uri)).arrayBuffer();
      // isEvalSupported:false evita que un PDF malicioso ejecute código
      const pdf = await lib.getDocument({ data, isEvalSupported: false }).promise;
      let text = "";
      for (let n = 1; n <= Math.min(pdf.numPages, 10); n++) {
        const content = await (await pdf.getPage(n)).getTextContent();
        let y: number | null = null;
        for (const item of content.items) {
          if (y !== null) text += Math.abs(item.transform[5] - y) > 3 ? "\n" : " ";
          text += item.str;
          y = item.transform[5];
        }
        text += "\n";
      }
      onText(text);
    })().catch(onError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);

  return null;
}
