import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Share } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";
import type { LibraryRecipe } from "@/utils/library";
import { explain, supabase, useAccount } from "@/utils/cloud";
import { saveTextFile } from "@/utils/files";
import { showAlert } from "@/utils/alert";

export default function PublishScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { formulas, userProfile } = useAppStore();
  const [id, setId] = useState<string | null>(params.id ?? null);
  const [author, setAuthor] = useState(userProfile.businessName || (userProfile.name === "Panadero" ? "" : userProfile.name));
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const signedIn = useAccount((s) => s.email !== null);

  const build = (): LibraryRecipe | null => {
    const f = formulas.find((x) => x.id === id);
    if (!f) return showAlert("Elige una receta", "Toca la fórmula que quieres publicar."), null;
    if (!author.trim()) return showAlert("Falta el autor", "Escribe cómo quieres aparecer."), null;
    if (!mine) return showAlert("Falta confirmar", "Marca que la receta es tuya o tienes permiso."), null;
    // Solo lo de la ficha: nunca precios ni costos
    return {
      id: `u-${f.id}`,
      name: f.name,
      author: author.trim(),
      category: f.area === "panaderia" ? "Panes" : "Pastelería",
      servings: f.pieces,
      info: f.description,
      allergens: f.allergens ?? [],
      ingredients: f.ingredients.map((i) => ({ shown: `${Math.round(i.grams * 10) / 10} g ${i.name}`, name: i.name, grams: i.grams })),
      steps: f.steps.map((s) => s.description),
      tips: f.notes ? [f.notes] : [],
    };
  };

  const sendOnline = async () => {
    if (!signedIn) return router.push("/account" as never);
    const recipe = build();
    if (!recipe || busy) return;
    setBusy(true);
    const { error } = await supabase.from("library_recipes").insert({ recipe });
    setBusy(false);
    if (error) return showAlert("No se pudo enviar", explain(error));
    setMine(false);
    showAlert("Receta enviada", "Aparecerá en la biblioteca cuando se apruebe.");
  };

  const sendFile = async () => {
    const recipe = build();
    if (!recipe) return;
    const text = JSON.stringify(recipe, null, 1);
    try {
      await saveTextFile(`${recipe.name}.json`, text, "application/json");
    } catch {
      await Share.share({ message: text });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Publicar mi receta</Text>
        <Text style={styles.note}>Se revisa antes de aparecer en la biblioteca. Se envía la ficha, sin precios ni costos, y lo publicado lo puede ver cualquiera.</Text>
        <View style={styles.chips}>
          {formulas.map((f) => (
            <TouchableOpacity key={f.id} style={[styles.chip, id === f.id && styles.chipOn]} onPress={() => setId(f.id)}>
              <Text style={id === f.id ? styles.chipTextOn : styles.chipText}>{f.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput testID="publish-author" style={styles.input} value={author} onChangeText={setAuthor} placeholder="Tu nombre o el de tu negocio" placeholderTextColor={Colors.light.textMuted} />
        <TouchableOpacity onPress={() => setMine(!mine)} testID="publish-mine">
          <Text style={styles.text}>{mine ? "☑" : "☐"} La receta es mía o tengo permiso para publicarla.</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => void sendOnline()} testID="publish-online">
          <Text style={styles.buttonText}>{signedIn ? "Enviar a revisión" : "Entrar para enviar"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.outline} onPress={() => void sendFile()}>
          <Text style={styles.link}>Enviar como archivo</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: 20, gap: 14 },
  link: { color: Colors.light.primary, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", color: Colors.light.text },
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  text: { fontSize: 14, color: Colors.light.text, lineHeight: 21 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { color: Colors.light.text },
  chipTextOn: { color: Colors.light.textInverse, fontWeight: "700" },
  input: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, padding: 12, color: Colors.light.text },
  button: { backgroundColor: Colors.light.primary, borderRadius: 14, padding: 15, alignItems: "center" },
  buttonText: { color: Colors.light.textInverse, fontWeight: "700" },
  outline: { borderWidth: 1, borderColor: Colors.light.primary, borderRadius: 12, padding: 13, alignItems: "center" },
});
