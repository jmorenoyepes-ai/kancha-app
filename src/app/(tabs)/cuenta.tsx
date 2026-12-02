import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Display, Eyebrow, Loading, T } from "@/components/ui";
import { API_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatCOP, formatDate } from "@/lib/format";
import { C, F, R, S } from "@/theme";

const STATUS: Record<string, string> = { PENDING: "Pendiente", PAID: "Pagado", PREPARING: "Preparando", SHIPPED: "Enviado", DELIVERED: "Entregado", CANCELLED: "Cancelado" };

export default function Cuenta() {
  const { ready, me } = useAuth();
  if (!ready) return <Loading />;
  return me ? <Perfil /> : <Login />;
}

function Login() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError((e as Error).message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.night }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + S.xl, padding: S.md, gap: S.md }} keyboardShouldPersistTaps="handled">
        <Eyebrow>Tu cuenta KANCHA</Eyebrow>
        <Display size={48}>Ingresa para guardar tus cupones</Display>
        <T style={{ color: C.chalk2 }}>Es la misma cuenta de la web: tus pedidos y cupones aparecen en los dos lados.</T>
        <TextInput style={st.input} value={email} onChangeText={setEmail} placeholder="Correo" placeholderTextColor={C.mute} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" accessibilityLabel="Correo" />
        <TextInput style={st.input} value={password} onChangeText={setPassword} placeholder="Contraseña" placeholderTextColor={C.mute} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} accessibilityLabel="Contraseña" />
        {error ? <T style={{ color: C.danger }}>{error}</T> : null}
        <Button label="Ingresar" onPress={submit} loading={busy} disabled={!email || !password} />
        <Button label="Crear cuenta en la web" kind="ghost" onPress={() => WebBrowser.openBrowserAsync(`${API_BASE}/cuenta/registro`)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Perfil() {
  const insets = useSafeAreaInsets();
  const { me, logout, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  if (!me) return null;
  return (
    <ScrollView
      style={{ backgroundColor: C.night }}
      contentContainerStyle={{ paddingTop: insets.top + S.lg, padding: S.md, gap: S.lg, paddingBottom: S.xl * 2 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.chalk} onRefresh={async () => { setRefreshing(true); await refresh(); setRefreshing(false); }} />}
    >
      <View>
        <Eyebrow>Mi cuenta</Eyebrow>
        <Display size={44} style={{ marginTop: S.sm }}>
          Hola, {me.name.split(" ")[0]}
        </Display>
        <T style={{ color: C.chalk2 }}>{me.email}</T>
      </View>

      <View style={st.card}>
        <T style={st.label}>Mis cupones</T>
        {me.coupons.length === 0 ? (
          <T style={{ color: C.chalk2 }}>Todavía no tienes cupones. Gánalos en los juegos.</T>
        ) : (
          me.coupons.map((c) => (
            <View key={c.code} style={st.row}>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.bold, letterSpacing: 1 }}>{c.code}</T>
                {c.expiresAt ? <T style={{ color: C.mute, fontSize: 12 }}>Vence el {formatDate(c.expiresAt)}</T> : null}
              </View>
              <T style={{ fontFamily: F.display, fontSize: 24, color: C.gold }}>{c.percent ? `${c.percent}%` : formatCOP(c.amount ?? 0)}</T>
            </View>
          ))
        )}
      </View>

      <View style={st.card}>
        <T style={st.label}>Mis pedidos</T>
        {me.orders.length === 0 ? (
          <T style={{ color: C.chalk2 }}>Aún no has hecho pedidos.</T>
        ) : (
          me.orders.map((o) => (
            <View key={o.number} style={st.row}>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.semibold }}>{o.number}</T>
                <T style={{ color: C.mute, fontSize: 12 }}>
                  {formatDate(o.createdAt)} · {STATUS[o.status] ?? o.status}
                </T>
              </View>
              <T style={{ fontFamily: F.bold }}>{formatCOP(o.total)}</T>
            </View>
          ))
        )}
      </View>

      <Button label="Cerrar sesión" kind="ghost" onPress={logout} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  input: { minHeight: 52, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.night2, paddingHorizontal: S.md, color: C.chalk, fontFamily: F.body, fontSize: 16 },
  card: { padding: S.lg, borderRadius: R.lg, backgroundColor: C.night2, borderWidth: 1, borderColor: C.line },
  label: { fontFamily: F.bold, fontSize: 12, color: C.chalk2, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: S.sm },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, gap: S.md },
});
