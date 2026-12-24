import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Lock } from "lucide-react-native";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";

export const useIsPro = () => useAppStore((s) => s.subscription !== "free");

export default function ProLock({ title, text }: { title: string; text: string }) {
  const setSubscription = useAppStore((s) => s.setSubscription);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Lock size={16} color={Colors.light.primary} />
        <Text style={styles.title}>{title} · Pro</Text>
      </View>
      <Text style={styles.text}>{text}</Text>
      <TouchableOpacity style={styles.button} onPress={() => setSubscription("pro")} testID="activate-pro">
        <Text style={styles.buttonText}>Activar Pro de prueba (gratis)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 16, padding: 16, gap: 10, marginBottom: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 15, fontWeight: "700", color: Colors.light.text, flex: 1 },
  text: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  button: { backgroundColor: Colors.light.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  buttonText: { color: Colors.light.textInverse, fontWeight: "700" },
});
