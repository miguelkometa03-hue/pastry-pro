import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { BAKER_CLUBS } from "@/constants/bakerClubs";
import Colors from "@/constants/colors";
import useAppStore from "@/store/useAppStore";

export default function BakerClubs() {
  const router = useRouter();
  const country = useAppStore((s) => s.userProfile.country);
  const [all, setAll] = useState(false);
  const local = BAKER_CLUBS.filter((c) => c.country === country);
  const shown = all ? [...local, ...BAKER_CLUBS.filter((c) => c.country !== country)] : local;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>CLUBES DE PANADEROS</Text>
      {!country ? (
        <TouchableOpacity onPress={() => router.push("/profile/me" as never)}>
          <Text style={styles.link}>Elige tu país en el perfil para ver el gremio de tu región ›</Text>
        </TouchableOpacity>
      ) : (
        !local.length && <Text style={styles.about}>Aún no tengo un gremio verificado para {country}.</Text>
      )}
      {shown.map((club) => (
        <TouchableOpacity key={club.url} style={styles.club} onPress={() => void Linking.openURL(club.url)}>
          <Text style={styles.name}>{club.name} · {club.country} ↗</Text>
          <Text style={styles.about}>{club.about}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity onPress={() => setAll(!all)} testID="all-clubs">
        <Text style={styles.link}>{all ? "Ver solo mi país" : "Ver otros países"}</Text>
      </TouchableOpacity>
      <Text style={styles.note}>Son organizaciones independientes; el enlace abre su sitio web.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 14, padding: 14, gap: 8, borderRadius: 16, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.card },
  title: { fontSize: 12, fontWeight: "700", letterSpacing: 1, color: Colors.light.primary },
  club: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.light.border },
  name: { fontSize: 15, fontWeight: "700", color: Colors.light.text },
  about: { fontSize: 13, color: Colors.light.textSecondary },
  link: { fontSize: 13, fontWeight: "700", color: Colors.light.primary, paddingVertical: 6 },
  note: { fontSize: 11, color: Colors.light.textMuted },
});
