import { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { CATALOG } from "@/constants/ingredientCatalog";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

interface Props {
  visible: boolean;
  used: string[];
  onPick: (name: string, type: "f" | "l" | "o") => void;
  onClose: () => void;
}

export default function IngredientCatalog({ visible, used, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const taken = new Set(used.map(plain));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Catálogo de ingredientes</Text>
          <TouchableOpacity style={styles.done} onPress={onClose}>
            <Text style={styles.doneText}>Listo</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar ingrediente..."
          placeholderTextColor={Colors.light.textMuted}
          testID="catalog-search"
        />
        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          {CATALOG.map(([category, items]) => {
            const found = items.filter(([name]) => plain(name).includes(plain(query)));
            if (!found.length) return null;
            return (
              <View key={category}>
                <Text style={styles.category}>{category}</Text>
                <View style={styles.chips}>
                  {found.map(([name, type]) => {
                    const on = taken.has(plain(name));
                    return (
                      <TouchableOpacity
                        key={name}
                        style={[styles.chip, on && styles.chipOn]}
                        disabled={on}
                        onPress={() => onPick(name, type)}
                      >
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.light.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  title: { flex: 1, fontSize: 18, fontWeight: "700", color: Colors.light.text },
  done: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: Colors.light.primary },
  doneText: { color: Colors.light.textInverse, fontWeight: "700" },
  search: {
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    color: Colors.light.text,
    fontSize: 16,
  },
  list: { padding: 16, paddingBottom: 40 },
  category: { marginTop: 14, marginBottom: 8, fontSize: 12, fontWeight: "700", color: Colors.light.primary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.backgroundTertiary },
  chipText: { fontSize: 14, color: Colors.light.text },
  chipTextOn: { color: Colors.light.textMuted },
});
