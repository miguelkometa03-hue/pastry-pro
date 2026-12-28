import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { create } from "zustand";
import { AppState, Platform } from "react-native";
import useAppStore from "@/store/useAppStore";

// La clave publishable es pública: los datos los protegen las reglas por fila de la base.
export const supabase = createClient(
  "https://etweubjnhctdmbfjjugj.supabase.co",
  "sb_publishable_09JQQV1Dkj8DBEPtnGYI7Q_Sxw4A3Cj",
  {
    auth: {
      storage: Platform.OS === "web" ? undefined : AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }
);

export interface Plan {
  status: "trial" | "active" | "free";
  has_pro: boolean;
  trial_ends_at: string;
  pro_until: string | null;
}

export const useAccount = create<{ userId: string | null; email: string | null; plan: Plan | null }>(() => ({
  userId: null,
  email: null,
  plan: null,
}));

/** Lee la sesión y el plan. Sin conexión se conserva lo último conocido. */
export async function refreshAccount() {
  const { data, error } = await supabase.auth.getSession();
  if (error) return;
  const user = data.session?.user;
  if (!user) {
    useAccount.setState({ userId: null, email: null, plan: null });
    useAppStore.getState().setSubscription("free");
    return;
  }
  useAccount.setState({ userId: user.id, email: user.email ?? "" });
  const { data: plan } = await supabase.from("my_subscription").select("status,has_pro,trial_ends_at,pro_until").maybeSingle();
  if (!plan) return;
  useAccount.setState({ plan: plan as Plan });
  useAppStore.getState().setSubscription(plan.has_pro ? "pro" : "free");
}

export function watchAccount() {
  const later = () => setTimeout(() => void refreshAccount(), 0);
  const unsubscribeStore = useAppStore.persist.onFinishHydration(later);
  if (useAppStore.persist.hasHydrated()) later();
  // No llamar a Supabase dentro del aviso de sesión: se bloquea.
  const { data } = supabase.auth.onAuthStateChange(later);
  const appState = AppState.addEventListener("change", (state) => {
    if (state === "active") later();
  });
  return () => {
    unsubscribeStore();
    data.subscription.unsubscribe();
    appState.remove();
  };
}

const MESSAGES: Record<string, string> = {
  "Invalid login credentials": "Correo o contraseña incorrectos.",
  "User already registered": "Ese correo ya tiene cuenta. Usa Entrar.",
  "Email not confirmed": "Confirma tu correo antes de entrar.",
};

export function explain(error: unknown) {
  const message = (error as { message?: string })?.message ?? "";
  if (/fetch|network/i.test(message)) return "Sin conexión. Intenta de nuevo.";
  const wait = message.match(/after (\d+) seconds/);
  if (wait) return `Espera ${wait[1]} segundos y vuelve a intentarlo.`;
  if (/rate limit/i.test(message)) return "Se hicieron demasiados intentos. Prueba más tarde.";
  if (MESSAGES[message]) return MESSAGES[message];
  // Los avisos propios ya están en español; los del servidor llegan en inglés.
  return /^(Escribe|Código|Ya usaste|El código|Inicia)/.test(message) ? message : "Algo salió mal. Intenta de nuevo.";
}

export async function backupFormulas() {
  const rows = useAppStore.getState().formulas.map((f) => ({ id: f.id, data: f, updated_at: new Date().toISOString() }));
  const userId = useAccount.getState().userId;
  if (!rows.length) return 0;
  const { error } = await supabase.from("formulas").upsert(rows.map((r) => ({ ...r, user_id: userId })), { onConflict: "user_id,id" });
  if (error) throw error;
  return rows.length;
}

/** Agrega las recetas de la copia que no estén en el teléfono; no reemplaza nada. */
export async function restoreFormulas() {
  const { data, error } = await supabase.from("formulas").select("data");
  if (error) throw error;
  const store = useAppStore.getState();
  const have = new Set(store.formulas.map((f) => f.id));
  const missing = (data ?? []).map((r) => r.data).filter((f) => f?.id && Array.isArray(f.ingredients) && !have.has(f.id));
  missing.forEach(store.addFormula);
  return missing.length;
}
