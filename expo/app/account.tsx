import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import Colors from "@/constants/colors";
import { backupFormulas, explain, refreshAccount, restoreFormulas, supabase, useAccount } from "@/utils/cloud";
import { showAlert } from "@/utils/alert";

const day = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

export default function AccountScreen() {
  const router = useRouter();
  const { email, plan } = useAccount();
  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refreshAccount();
  }, []);

  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      showAlert("No se pudo", explain(error));
    } finally {
      setBusy(false);
    }
  };

  const signUp = () =>
    run(async () => {
      if (!mail.includes("@") || password.length < 8) throw new Error("Escribe un correo y una contraseña de 8 caracteres o más.");
      const { data, error } = await supabase.auth.signUp({ email: mail.trim(), password, options: { data: { full_name: name.trim() || undefined } } });
      if (error) throw error;
      setPassword("");
      if (!data.session) showAlert("Revisa tu correo", "Confirma la cuenta y luego entra.");
    });

  const signIn = () =>
    run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: mail.trim(), password });
      if (error) throw error;
      setPassword("");
    });

  const redeem = () =>
    run(async () => {
      const { data, error } = await supabase.rpc("redeem_code", { p_code: code });
      if (error) throw error;
      setCode("");
      await refreshAccount();
      showAlert("Plan activado", `Tienes Pro hasta el ${day(data as string)}.`);
    });

  const remove = () =>
    showAlert("Eliminar cuenta", "Se borran tu cuenta, tu plan y la copia en la nube. Las recetas del teléfono se quedan.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            const { error } = await supabase.rpc("delete_my_account");
            if (error) throw error;
            await supabase.auth.signOut({ scope: "local" });
          }),
      },
    ]);

  const planText = !plan
    ? "Consultando tu plan…"
    : plan.status === "active" && plan.pro_until
      ? `Pro activo hasta el ${day(plan.pro_until)}`
      : plan.status === "trial"
        ? `Prueba Pro hasta el ${day(plan.trial_ends_at)}`
        : "Plan Básico. Activa Pro con un código.";

  const button = (label: string, onPress: () => void, id: string, outline = false) => (
    <TouchableOpacity style={[outline ? styles.outline : styles.button, busy && styles.busy]} onPress={onPress} disabled={busy} testID={id}>
      <Text style={outline ? styles.link : styles.buttonText}>{label}</Text>
    </TouchableOpacity>
  );

  const input = (value: string, set: (v: string) => void, placeholder: string, id: string, secure = false) => (
    <TextInput style={styles.input} value={value} onChangeText={set} placeholder={placeholder} placeholderTextColor={Colors.light.textMuted}
      secureTextEntry={secure} autoCapitalize={id === "account-name" ? "words" : id === "account-code" ? "characters" : "none"} autoCorrect={false} testID={id} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mi cuenta</Text>
        {email === null ? (
          <>
            <Text style={styles.note}>Crea tu cuenta y prueba Pro 10 días gratis. Para calcular no la necesitas.</Text>
            {input(name, setName, "Tu nombre (solo al crear la cuenta)", "account-name")}
            {input(mail, setMail, "Correo", "account-mail")}
            {input(password, setPassword, "Contraseña (mínimo 8)", "account-password", true)}
            {button("Crear cuenta", signUp, "account-signup")}
            {button("Entrar", signIn, "account-signin", true)}
            <Text style={styles.note}>Al crear la cuenta aceptas la política de privacidad, que está en Ajustes.</Text>
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.text}>{email}</Text>
              <Text style={styles.plan} testID="account-plan">{planText}</Text>
            </View>
            {input(code, setCode, "Código de activación", "account-code")}
            {button("Activar código", redeem, "account-redeem")}
            {button("Guardar copia de mis recetas", () => run(async () => showAlert("Copia guardada", `${await backupFormulas()} recetas en la nube.`)), "account-backup", true)}
            {button("Traer recetas de la nube", () => run(async () => showAlert("Listo", `Se agregaron ${await restoreFormulas()} recetas.`)), "account-restore", true)}
            {button("Cerrar sesión", () => run(async () => { await supabase.auth.signOut({ scope: "local" }); }), "account-signout", true)}
            <TouchableOpacity onPress={remove} testID="account-delete">
              <Text style={styles.danger}>Eliminar mi cuenta</Text>
            </TouchableOpacity>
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
  note: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  text: { fontSize: 14, color: Colors.light.textSecondary },
  plan: { fontSize: 16, fontWeight: "700", color: Colors.light.text },
  card: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 14, padding: 14, gap: 6 },
  input: { backgroundColor: Colors.light.card, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 12, padding: 12, color: Colors.light.text },
  button: { backgroundColor: Colors.light.primary, borderRadius: 14, padding: 14, alignItems: "center" },
  buttonText: { color: Colors.light.textInverse, fontWeight: "700" },
  outline: { borderWidth: 1, borderColor: Colors.light.primary, borderRadius: 12, padding: 13, alignItems: "center" },
  busy: { opacity: 0.6 },
  danger: { color: Colors.light.error, textAlign: "center", padding: 10, fontWeight: "600" },
});
