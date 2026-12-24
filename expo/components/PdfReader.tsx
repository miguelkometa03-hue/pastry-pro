import { File } from "expo-file-system";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { PDFJS, PDFJS_WORKER } from "@/utils/pdfjs";

interface Props {
  uri: string;
  onText: (text: string) => void;
  onError: () => void;
}

// isEvalSupported:false evita que un PDF malicioso ejecute código
const page = (base64: string) => `<!DOCTYPE html><html><body><script src="${PDFJS}"></script><script>
(async () => {
  const send = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "${PDFJS_WORKER}";
    const data = Uint8Array.from(atob("${base64}"), (c) => c.charCodeAt(0));
    const pdf = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
    let text = "";
    for (let n = 1; n <= Math.min(pdf.numPages, 10); n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      let y = null;
      for (const item of content.items) {
        if (y !== null && Math.abs(item.transform[5] - y) > 3) text += "\\n";
        else if (y !== null) text += " ";
        text += item.str;
        y = item.transform[5];
      }
      text += "\\n";
    }
    send({ text });
  } catch (e) { send({ error: true }); }
})();
</script></body></html>`;

/** Lee el texto de un PDF con un navegador oculto (necesita internet). */
export default function PdfReader({ uri, onText, onError }: Props) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    new File(uri).base64().then((b) => setHtml(page(b)), onError);
    const timer = setTimeout(onError, 40000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);

  if (!html) return null;
  return (
    <View style={{ width: 1, height: 1, opacity: 0 }}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        onError={onError}
        onMessage={(event) => {
          const message = JSON.parse(event.nativeEvent.data);
          if (message.error) onError();
          else onText(message.text);
        }}
      />
    </View>
  );
}
