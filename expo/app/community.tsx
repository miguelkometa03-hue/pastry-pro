import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";
import { BUNDLED, fetchLibrary, libraryToFormula, type LibraryRecipe } from "@/utils/library";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function LibraryScreen() {
  const router = useRouter();
  const addFormula = useAppStore((s) => s.addFormula);
  const [recipes, setRecipes] = useState<LibraryRecipe[]>(BUNDLED);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    void fetchLibrary().then(setRecipes);
  }, []);

  const categories = ["Todas", ...new Set(recipes.map((r) => r.category))];
  const query = plain(search.trim());
  const shown = recipes.filter(
    (r) =>
      (category === "Todas" || r.category === category) &&
      (!query || plain([r.name, r.author, r.country, ...r.ingredients.map((i) => i.name)].join(" ")).includes(query))
  );

  const save = (r: LibraryRecipe) => {
    const formula = libraryToFormula(r);
    addFormula(formula);
    router.push(`/ficha/${formula.id}` as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Biblioteca de recetas</Text>
        <TextInput testID="library-search" style={styles.input} value={search} onChangeText={setSearch} placeholder="Buscar por nombre o ingrediente" placeholderTextColor={Colors.light.textMuted} />
        <View style={styles.chips}>
          {categories.map((c) => (
            <TouchableOpacity key={c} style={[styles.chip, category === c && styles.chipOn]} onPress={() => setCategory(c)}>
              <Text style={category === c ? styles.chipTextOn : styles.chipText}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.outline} onPress={() => router.push("/publish" as never)} testID="library-publish">
          <Text style={styles.link}>Publicar mi receta</Text>
        </TouchableOpacity>
        {shown.length === 0 && <Text style={styles.note}>No hay recetas con esa búsqueda.</Text>}
        {shown.map((r) => (
          <View key={r.id} style={styles.card}>
            <TouchableOpacity onPress={() => setOpenId(openId === r.id ? null : r.id)} testID={`recipe-${r.id}`}>
              <Text style={styles.name}>{r.name}</Text>
              <Text style={styles.note}>{[r.country, `Rinde ${r.servings}`, `Por ${r.author}`].filter(Boolean).join(" · ")}</Text>
            </TouchableOpacity>
            {openId === r.id && (
              <>
                {!!r.info && <Text style={styles.note}>{r.info}</Text>}
                <Text style={styles.head}>Ingredientes</Text>
                {r.ingredients.map((i, n) => <Text key={n} style={styles.text}>• {i.shown}</Text>)}
                <Text style={styles.head}>Preparación</Text>
                {r.steps.map((s, n) => <Text key={n} style={styles.text}>{n + 1}. {s}</Text>)}
                {r.tips.length > 0 && <Text style={styles.head}>Consejos</Text>}
                {r.tips.map((t, n) => <Text key={n} style={styles.text}>• {t}</Text>)}
                {!!r.eggFree && <Text style={styles.text}>{r.eggFree}</Text>}
                <Text style={styles.head}>Alérgenos</Text>
                <Text style={styles.text}>{r.allergens.join(", ") || "Sin indicar"}. Revisa las etiquetas de tus productos.</Text>
                {!!r.source && <Text style={styles.note}>{r.source}. Los pesos en gramos de piezas y líquidos son aproximados.</Text>}
                <TouchableOpacity style={styles.button} onPress={() => save(r)} testID={`save-${r.id}`}>
                  <Text style={styles.buttonText}>Guardar en mis fórmulas</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: 20, gap: 12 },
  link: { color: Colors.light.primary, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", color: Colors.light.text },
  input: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, padding: 12, color: Colors.light.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { color: Colors.light.text, fontSize: 13 },
  chipTextOn: { color: Colors.light.textInverse, fontSize: 13, fontWeight: "700" },
  outline: { borderWidth: 1, borderColor: Colors.light.primary, borderRadius: 12, padding: 12, alignItems: "center" },
  card: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 14, padding: 14, gap: 6 },
  name: { fontSize: 17, fontWeight: "700", color: Colors.light.text },
  head: { fontSize: 13, fontWeight: "800", color: Colors.light.primary, marginTop: 8 },
  text: { fontSize: 14, color: Colors.light.text, lineHeight: 21 },
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  button: { backgroundColor: Colors.light.primary, borderRadius: 12, padding: 13, alignItems: "center", marginTop: 8 },
  buttonText: { color: Colors.light.textInverse, fontWeight: "700" },
});
