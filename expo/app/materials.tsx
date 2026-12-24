import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import Colors from "@/constants/colors";
import { formatCurrency } from "@/constants/appConfig";
import useAppStore from "@/store/useAppStore";
import { useIsPro } from "@/components/ProLock";
import { ingredientNeeds, todayKey } from "@/utils/materials";

const fmt = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${Math.round(g)} g`);

export default function MaterialsScreen() {
  const router = useRouter();
  const { productionPlan, formulas, stock, setStock, ingredientPrices, currency } = useAppStore();
  const isPro = useIsPro();
  const [days, setDays] = useState(7);

  const end = new Date();
  end.setDate(end.getDate() + days - 1);
  const from = todayKey();
  const to = todayKey(end);
  const items = productionPlan.filter((p) => p.status !== "completado" && p.date >= from && p.date <= to);
  const needs = ingredientNeeds(items, formulas);
  let buyTotal = 0;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Materia prima</Text>
        <View style={styles.chips}>
          {[1, 7, 14, 30].map((d) => (
            <TouchableOpacity key={d} style={[styles.chip, days === d && styles.chipOn]} onPress={() => setDays(d)}>
              <Text style={days === d ? styles.chipTextOn : styles.chipText}>{d === 1 ? "Hoy" : `${d} días`}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.note}>{items.length === 1 ? "1 producción" : `${items.length} producciones`} sin completar. Al marcar una como completada se descuenta del inventario.</Text>
        {needs.length === 0 && <Text style={styles.note}>Agrega producciones en la pestaña Producción para ver lo que necesitas.</Text>}
        {needs.map((need) => {
          const have = parseFloat(stock[need.key] ?? "") || 0;
          const missing = Math.max(0, need.grams - have);
          const pack = ingredientPrices[need.key];
          const size = parseFloat(pack?.grams ?? "") || 0;
          const packs = missing > 0 && size > 0 ? Math.ceil(missing / size - 1e-9) : 0;
          const cost = packs * (parseFloat(pack?.price ?? "") || 0);
          buyTotal += cost;
          return (
            <View key={need.key} style={styles.card}>
              <Text style={styles.name}>{need.name}</Text>
              <Text style={styles.note}>Necesitas {fmt(need.grams)}</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Tengo (g)</Text>
                <TextInput testID={`stock-${need.key}`} style={styles.input} value={stock[need.key] ?? ""} onChangeText={(v) => setStock(need.key, v.replace(",", ".").replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad" selectTextOnFocus placeholder="0" placeholderTextColor={Colors.light.textMuted} />
              </View>
              <Text style={missing > 0 ? styles.missing : styles.ok}>
                {missing > 0 ? `Falta ${fmt(missing)}` : "Alcanza"}
                {packs ? ` · ${packs} × paquete de ${fmt(size)}` : ""}
                {isPro && cost ? ` · ${formatCurrency(cost, currency)}` : ""}
              </Text>
            </View>
          );
        })}
        {isPro && buyTotal > 0 && <Text style={styles.total}>Compra estimada: {formatCurrency(buyTotal, currency)}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: 20, gap: 12 },
  link: { color: Colors.light.primary, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", color: Colors.light.text },
  chips: { flexDirection: "row", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: Colors.light.border },
  chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  chipText: { color: Colors.light.text },
  chipTextOn: { color: Colors.light.textInverse, fontWeight: "700" },
  card: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 14, padding: 14, gap: 6 },
  name: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { flex: 1, color: Colors.light.text },
  input: { width: 110, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 8, textAlign: "center", color: Colors.light.text },
  missing: { color: Colors.light.error, fontWeight: "700" },
  ok: { color: Colors.light.success, fontWeight: "700" },
  total: { fontSize: 18, fontWeight: "800", color: Colors.light.text },
});
