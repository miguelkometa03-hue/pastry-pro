import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import Colors from "@/constants/colors";
import { ALLERGENS, suggestAllergens } from "@/utils/allergens";

export interface Ficha {
  description: string;
  notes: string;
  allergens: string[];
}

export const EMPTY_FICHA: Ficha = { description: "", notes: "", allergens: [] };

export default function FichaFields({ value, onChange, ingredientNames }: { value: Ficha; onChange: (f: Ficha) => void; ingredientNames: string[] }) {
  const unmarked = suggestAllergens(ingredientNames).filter((a) => !value.allergens.includes(a));
  const field = (key: "description" | "notes", label: string, placeholder: string) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={value[key]} onChangeText={(v) => onChange({ ...value, [key]: v })}
        placeholder={placeholder} placeholderTextColor={Colors.light.textMuted} multiline testID={`lab-${key}`} />
    </>
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>FICHA TÉCNICA</Text>
      {field("description", "Descripción del producto", "Describe el producto...")}
      {field("notes", "Comentarios del proceso", "Conservación, presentación, trucos...")}
      <Text style={styles.label}>Alérgenos que contiene (toca para marcar)</Text>
      <View style={styles.chips}>
        {ALLERGENS.map((name) => {
          const on = value.allergens.includes(name);
          return (
            <TouchableOpacity key={name} style={[styles.chip, on && styles.chipOn]} testID={`lab-allergen-${name}`}
              onPress={() => onChange({ ...value, allergens: ALLERGENS.filter((a) => (a === name ? !on : value.allergens.includes(a))) })}>
              <Text style={on ? styles.chipTextOn : styles.chipText}>{name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {unmarked.length > 0 && <Text style={styles.warning}>Revisa: tus ingredientes sugieren {unmarked.join(", ")}.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 16, padding: 16, marginBottom: 12 },
  title: { fontSize: 12, fontWeight: "700", letterSpacing: 1, color: Colors.light.primary },
  label: { fontSize: 13, color: Colors.light.textSecondary, marginTop: 14, marginBottom: 6 },
  input: { minHeight: 72, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, padding: 12, fontSize: 14, color: Colors.light.text, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { fontSize: 13, color: Colors.light.text },
  chipTextOn: { fontSize: 13, color: Colors.light.textInverse, fontWeight: "700" },
  warning: { marginTop: 10, fontSize: 13, color: Colors.light.warning },
});
