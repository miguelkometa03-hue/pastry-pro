import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";
import ProLock, { useIsPro } from "@/components/ProLock";
import { DEFAULT_AI_MODEL, reviewWithAi } from "@/utils/aiReview";
import { showAlert } from "@/utils/alert";

// La clave se guarda aparte: no entra en las recetas ni en los archivos que se descargan
const KEY_STORE = "pastry-ai-key";
const MODEL_STORE = "pastry-ai-model";

export default function AiReviewScreen() {
  const router = useRouter();
  const isPro = useIsPro();
  const formulas = useAppStore((s) => s.formulas);
  const [key, setKey] = useState("");
  const [model, setModel] = useState(DEFAULT_AI_MODEL);
  const [mode, setMode] = useState<"receta" | "foto">("receta");
  const [formulaId, setFormulaId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ uri: string; base64: string; mimeType: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(KEY_STORE).then((v) => v && setKey(v));
    void AsyncStorage.getItem(MODEL_STORE).then((v) => v && setModel(v));
  }, []);

  const saveKey = (v: string) => {
    setKey(v.trim());
    void AsyncStorage.setItem(KEY_STORE, v.trim());
  };
  const saveModel = (v: string) => {
    setModel(v.trim());
    void AsyncStorage.setItem(MODEL_STORE, v.trim());
  };

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, base64: true });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset?.base64) return;
    if (asset.base64.length > 14_000_000) {
      showAlert("Foto muy grande", "Elige una foto de menos de 10 MB.");
      return;
    }
    const base64 = asset.base64.replace(/^data:[^,]+,/, "");
    setPhoto({ uri: asset.uri, base64, mimeType: asset.mimeType ?? "image/jpeg" });
  };

  const send = async () => {
    const formula = formulas.find((f) => f.id === formulaId);
    if (!key) return showAlert("Falta la clave", "Pega tu clave de Gemini.");
    if (mode === "receta" && !formula) return showAlert("Elige una receta", "Toca una de tus fórmulas.");
    if (mode === "foto" && !photo) return showAlert("Falta la foto", "Elige una foto del producto.");
    const prompt = mode === "receta" && formula
      ? `Eres un maestro panadero y pastelero. Revisa esta receta y responde en español, breve: proporciones fuera de lo común, pasos que faltan y 3 mejoras concretas.\n\n${formula.name} (${formula.area})\n${formula.ingredients.map((i) => `${i.name}: ${Math.round(i.grams)} g (${i.percentage}%)`).join("\n")}\nPasos:\n${formula.steps.map((s) => s.description).join("\n")}`
      : "Eres un maestro panadero y pastelero. Analiza la foto de este producto y responde en español, breve: color, forma, miga o acabado que se vean, posibles causas de defectos y qué ajustar. No afirmes que es seguro comerlo ni que está bien cocido.";
    setBusy(true);
    setAnswer("");
    try {
      setAnswer(await reviewWithAi(key, model || DEFAULT_AI_MODEL, prompt, mode === "foto" ? photo ?? undefined : undefined));
    } catch (e) {
      showAlert("No se pudo revisar", e instanceof TypeError ? "Sin conexión con el servicio." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Revisión con IA</Text>
        {!isPro ? (
          <ProLock title="Revisión con IA" text="Opiniones sobre tus recetas y fotos de producto." />
        ) : (
          <>
            <View style={styles.chips}>
              {(["receta", "foto"] as const).map((m) => (
                <TouchableOpacity key={m} style={[styles.chip, mode === m && styles.chipOn]} onPress={() => { setMode(m); setAnswer(""); }}>
                  <Text style={mode === m ? styles.chipTextOn : styles.chipText}>{m === "receta" ? "Receta" : "Foto del producto"}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {mode === "receta" ? (
              <View style={styles.chips}>
                {formulas.map((f) => (
                  <TouchableOpacity key={f.id} style={[styles.chip, formulaId === f.id && styles.chipOn]} onPress={() => setFormulaId(f.id)}>
                    <Text style={formulaId === f.id ? styles.chipTextOn : styles.chipText}>{f.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <>
                <TouchableOpacity style={styles.outline} onPress={pickPhoto} testID="ai-photo">
                  <Text style={styles.link}>Elegir foto</Text>
                </TouchableOpacity>
                {photo && <Image source={{ uri: photo.uri }} style={styles.photo} />}
              </>
            )}
            <Text style={styles.label}>Tu clave de Gemini</Text>
            <TextInput testID="ai-key" style={styles.input} value={key} onChangeText={saveKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Pega tu clave" placeholderTextColor={Colors.light.textMuted} />
            <TouchableOpacity onPress={() => void Linking.openURL("https://aistudio.google.com/apikey")}>
              <Text style={styles.link}>Conseguir una clave en Google AI Studio ↗</Text>
            </TouchableOpacity>
            <Text style={styles.label}>Modelo</Text>
            <TextInput style={styles.input} value={model} onChangeText={saveModel} autoCapitalize="none" autoCorrect={false} />
            <Text style={styles.note}>Al tocar Enviar, la receta o la foto van a Google. En el nivel gratuito, Google puede usar lo enviado para mejorar sus productos. No envíes fotos de personas ni recetas secretas.</Text>
            <TouchableOpacity style={styles.button} onPress={send} disabled={busy} testID="ai-send">
              {busy ? <ActivityIndicator color={Colors.light.textInverse} /> : <Text style={styles.buttonText}>Enviar a revisión</Text>}
            </TouchableOpacity>
            {!!answer && (
              <View style={styles.answer}>
                <Text selectable style={styles.label}>{answer}</Text>
                <Text style={styles.note}>La IA puede equivocarse. Confirma antes de cambiar tu producción.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: 20, gap: 12 },
  link: { color: Colors.light.primary, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", color: Colors.light.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { color: Colors.light.text },
  chipTextOn: { color: Colors.light.textInverse, fontWeight: "700" },
  outline: { borderWidth: 1, borderColor: Colors.light.primary, borderRadius: 12, padding: 12, alignItems: "center" },
  photo: { width: "100%", height: 220, borderRadius: 14 },
  label: { color: Colors.light.text, fontSize: 14, lineHeight: 21 },
  input: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 12, color: Colors.light.text },
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  button: { backgroundColor: Colors.light.primary, borderRadius: 14, padding: 15, alignItems: "center" },
  buttonText: { color: Colors.light.textInverse, fontWeight: "700" },
  answer: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 14, padding: 14, gap: 10 },
});
