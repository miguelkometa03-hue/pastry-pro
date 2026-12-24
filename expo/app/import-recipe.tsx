import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import PdfReader from "@/components/PdfReader";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";
import { draftToFormula } from "@/utils/draftToFormula";
import { readImageText } from "@/utils/ocr";
import { Draft, parseRecipeText, textFromHtml } from "@/utils/recipeParser";

interface Row { name: string; grams: string; approx: boolean }

export default function ImportRecipeScreen() {
  const router = useRouter();
  const addFormula = useAppStore((s) => s.addFormula);
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [pdfUri, setPdfUri] = useState("");
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [steps, setSteps] = useState("");

  const review = (source: string) => {
    setBusy("");
    setPdfUri("");
    const draft = parseRecipeText(source);
    setText(source);
    if (!draft.ingredients.length) {
      setMessage("No encontré ingredientes con cantidades. Corrige el texto (un ingrediente por línea, por ejemplo «500 g harina») y toca Revisar.");
      return;
    }
    setMessage("");
    setName(draft.name);
    setRows(draft.ingredients.map((i) => ({ name: i.name, grams: i.grams ? String(i.grams) : "", approx: i.approx })));
    setSteps(draft.steps.join("\n"));
  };

  const fail = (reason: string) => {
    setBusy("");
    setPdfUri("");
    setMessage(reason);
  };

  const fromLink = async () => {
    const link = url.trim();
    if (!/^https?:\/\//i.test(link)) return setMessage("Pega un enlace que empiece por http.");
    setBusy("Leyendo la página...");
    try {
      const response = await fetch(link);
      if (!response.ok) throw new Error(String(response.status));
      review(textFromHtml(await response.text()).slice(0, 20000));
    } catch {
      fail(
        Platform.OS === "web"
          ? "El navegador no deja leer esa página. Copia el texto de la receta y pégalo abajo, o usa la app del teléfono."
          : "No pude abrir esa página. Copia el texto de la receta y pégalo abajo."
      );
    }
  };

  const fromPhoto = async (camera: boolean) => {
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return setMessage("Sin permiso para usar la cámara.");
      }
      const options = { mediaTypes: ["images" as const], quality: 1 };
      const picked = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (picked.canceled) return;
      setBusy("Leyendo la foto...");
      review(await readImageText(picked.assets[0].uri));
    } catch {
      fail("No pude leer la foto. Prueba con más luz y la hoja derecha.");
    }
  };

  const fromPdf = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
    if (picked.canceled) return;
    setMessage("");
    setBusy("Leyendo el PDF...");
    setPdfUri(picked.assets[0].uri);
  };

  const setRow = (index: number, patch: Partial<Row>) =>
    setRows((prev) => prev && prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const save = () => {
    const draft: Draft = {
      name,
      ingredients: (rows ?? []).map((r) => ({
        name: r.name,
        grams: parseFloat(r.grams.replace(",", ".")) || 0,
        approx: r.approx,
      })),
      steps: steps.split("\n"),
    };
    if (!draft.ingredients.some((i) => i.name.trim() && i.grams > 0)) {
      return setMessage("Escribe los gramos de al menos un ingrediente.");
    }
    const formula = draftToFormula(draft);
    addFormula(formula);
    router.replace(`/ficha/${formula.id}` as never);
  };

  const button = (label: string, onPress: () => void, testID?: string) => (
    <TouchableOpacity style={styles.button} onPress={onPress} disabled={!!busy} testID={testID}>
      <Text style={styles.buttonText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (rows ? setRows(null) : router.back())}>
          <Text style={styles.back}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{rows ? "Revisa antes de guardar" : "Importar receta"}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!!busy && (
          <View style={styles.row}>
            <ActivityIndicator color={Colors.light.primary} />
            <Text style={styles.label}>{busy}</Text>
          </View>
        )}
        {!!message && <Text style={styles.message}>{message}</Text>}
        {!!pdfUri && (
          <PdfReader
            uri={pdfUri}
            onText={(t) =>
              t.trim() ? review(t) : fail("Ese PDF es una imagen escaneada, sin texto. Toma una foto de la página.")
            }
            onError={() => fail("No pude leer el PDF. Revisa tu conexión a internet.")}
          />
        )}

        {rows ? (
          <>
            <Text style={styles.label}>Nombre</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} testID="draft-name" />
            <Text style={styles.label}>Ingredientes y gramos (≈ = conversión aproximada, revísala)</Text>
            {rows.map((r, i) => (
              <View key={i} style={styles.row}>
                <TextInput style={[styles.input, styles.flex]} value={r.name} onChangeText={(v) => setRow(i, { name: v })} />
                <Text style={styles.approx}>{r.approx ? "≈" : " "}</Text>
                <TextInput
                  style={[styles.input, styles.grams]}
                  value={r.grams}
                  onChangeText={(v) => setRow(i, { grams: v, approx: false })}
                  keyboardType="decimal-pad"
                  placeholder="g"
                  placeholderTextColor={Colors.light.textMuted}
                />
                <TouchableOpacity onPress={() => setRows(rows.filter((_, n) => n !== i))} hitSlop={8}>
                  <Text style={styles.remove}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            {button("Agregar ingrediente", () => setRows([...rows, { name: "", grams: "", approx: false }]))}
            <Text style={styles.label}>Pasos (uno por línea)</Text>
            <TextInput style={[styles.input, styles.area]} value={steps} onChangeText={setSteps} multiline />
            <TouchableOpacity style={styles.save} onPress={save} testID="draft-save">
              <Text style={styles.saveText}>Guardar receta</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>Foto de un libro o un apunte</Text>
            <View style={styles.row}>
              {Platform.OS !== "web" && button("Tomar foto", () => fromPhoto(true))}
              {button("Elegir imagen", () => fromPhoto(false), "from-image")}
              {button("Abrir PDF", fromPdf, "from-pdf")}
            </View>
            <Text style={styles.label}>Enlace de una página web</Text>
            <TextInput
              style={styles.input}
              value={url}
              onChangeText={setUrl}
              placeholder="https://..."
              placeholderTextColor={Colors.light.textMuted}
              autoCapitalize="none"
              keyboardType="url"
            />
            {button("Leer enlace", fromLink)}
            <Text style={styles.label}>O pega el texto de la receta</Text>
            <TextInput
              style={[styles.input, styles.area]}
              value={text}
              onChangeText={setText}
              multiline
              placeholder={"Pan de campo\nIngredientes\n500 g harina\n325 ml agua\nPreparación\nMezclar..."}
              placeholderTextColor={Colors.light.textMuted}
              testID="import-text"
            />
            <TouchableOpacity style={styles.save} onPress={() => review(text)} testID="import-review">
              <Text style={styles.saveText}>Revisar</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  header: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  back: { color: Colors.light.primary, fontWeight: "700", paddingVertical: 8 },
  title: { fontSize: 22, fontWeight: "800", color: Colors.light.text },
  content: { padding: 16, gap: 10, paddingBottom: 48 },
  label: { fontSize: 13, color: Colors.light.textSecondary, marginTop: 10 },
  message: { fontSize: 14, color: Colors.light.warning },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "nowrap" },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    padding: 10,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.card,
  },
  flex: { flex: 1, minWidth: 0 },
  grams: { width: 80, textAlign: "center" },
  area: { minHeight: 140, textAlignVertical: "top" },
  approx: { width: 14, color: Colors.light.warning, fontWeight: "700" },
  remove: { color: Colors.light.error, fontSize: 16, padding: 4 },
  button: {
    flexGrow: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  buttonText: { color: Colors.light.primary, fontWeight: "700", fontSize: 13 },
  save: { alignItems: "center", padding: 14, borderRadius: 12, backgroundColor: Colors.light.primary, marginTop: 8 },
  saveText: { color: Colors.light.textInverse, fontWeight: "700", fontSize: 15 },
});
