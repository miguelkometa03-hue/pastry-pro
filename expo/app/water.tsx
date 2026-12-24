import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import Colors from "@/constants/colors";
import useAppStore, { type WaterInputs } from "@/store/useAppStore";

const num = (t: string) => {
  const n = parseFloat(t.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

const FIELDS: [keyof WaterInputs, string][] = [
  ["dough", "Temperatura deseada de la masa (°C)"],
  ["room", "Temperatura del lugar (°C)"],
  ["flour", "Temperatura de la harina (°C)"],
  ["friction", "Calor del amasado (°C)"],
  ["tap", "Temperatura del agua de la llave (°C)"],
];

export default function WaterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ water?: string }>();
  const { waterInputs, setWaterInputs } = useAppStore();
  const [water, setWater] = useState(params.water && params.water !== "0" ? params.water : "");

  const [dough, room, flour, friction, tap] = FIELDS.map(([k]) => num(waterInputs[k]));
  const target = dough !== null && room !== null && flour !== null && friction !== null ? 3 * dough - (room + flour + friction) : null;
  const total = num(water);
  const needsIce = target !== null && tap !== null && target < tap;
  const ice = needsIce && total ? (total * (tap - target)) / (tap + 80) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Agua y hielo</Text>
        {FIELDS.map(([key, label]) => (
          <View key={key} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <TextInput testID={`water-${key}`} style={styles.input} value={waterInputs[key]} onChangeText={(v) => setWaterInputs({ [key]: v })} keyboardType="numbers-and-punctuation" selectTextOnFocus placeholder="—" placeholderTextColor={Colors.light.textMuted} />
          </View>
        ))}
        <View style={styles.row}>
          <Text style={styles.label}>Agua de la receta (g)</Text>
          <TextInput testID="water-total" style={styles.input} value={water} onChangeText={setWater} keyboardType="decimal-pad" selectTextOnFocus placeholder="0" placeholderTextColor={Colors.light.textMuted} />
        </View>

        <View style={styles.result} testID="water-result">
          {target === null ? (
            <Text style={styles.note}>Escribe las temperaturas para ver el resultado.</Text>
          ) : (
            <>
              <Text style={styles.big}>Agua a {Math.round(target * 10) / 10} °C</Text>
              {needsIce && total ? (
                ice <= total ? (
                  <Text style={styles.big}>{Math.round(ice)} g de hielo + {Math.round(total - ice)} g de agua</Text>
                ) : (
                  <Text style={styles.warn}>Ni con todo en hielo se llega. Enfría la harina o el lugar.</Text>
                )
              ) : null}
              {needsIce && !total ? <Text style={styles.note}>Escribe el agua de la receta para calcular el hielo.</Text> : null}
              {tap === null ? <Text style={styles.note}>Escribe la temperatura de la llave para saber si hace falta hielo.</Text> : null}
              {target > 45 ? <Text style={styles.warn}>Agua tan caliente puede dañar la levadura. Revisa los datos.</Text> : null}
            </>
          )}
        </View>
        <Text style={styles.note}>El calor del amasado cambia con cada amasadora. Mide la masa al terminar y ajusta ese valor.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: 20, gap: 12 },
  back: { color: Colors.light.primary, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", color: Colors.light.text },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { flex: 1, color: Colors.light.text, fontSize: 14 },
  input: { width: 90, backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 10, textAlign: "center", color: Colors.light.text },
  result: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.primary, borderRadius: 16, padding: 16, gap: 8 },
  big: { fontSize: 20, fontWeight: "700", color: Colors.light.text },
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  warn: { fontSize: 13, color: Colors.light.error, lineHeight: 19 },
});
