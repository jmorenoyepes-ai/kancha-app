import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { Button, Display, Eyebrow, PressableScale, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { C, F, R, S } from "@/theme";

type Mode = "login" | "register";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Ingresar o crear la cuenta KANCHA sin salir de la app. */
export function AuthForm({ title, note, onDone, initial = "login" }: { title?: string; note?: string; onDone?: () => void; initial?: Mode }) {
  const { login, register } = useAuth();
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // validación en el celular antes de enviar, con el mismo criterio del servidor
  function check(): string | null {
    if (mode === "register" && name.trim().length < 2) return "Escribe tu nombre.";
    if (!EMAIL.test(email.trim())) return "Escribe un correo válido.";
    if (mode === "register" && password.length < 8) return "La contraseña debe tener mínimo 8 caracteres.";
    if (!password) return "Escribe tu contraseña.";
    return null;
  }

  async function submit() {
    const bad = check();
    if (bad) {
      setError(bad);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onDone?.();
    } catch (e) {
      setError((e as Error).message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  }

  function switchTo(m: Mode) {
    if (m === mode) return;
    Haptics.selectionAsync();
    setMode(m);
    setError("");
  }

  return (
    <View style={{ gap: S.md }}>
      <Eyebrow>Tu cuenta KANCHA</Eyebrow>
      <Display size={44}>{title ?? (mode === "login" ? "Ingresa a tu cuenta" : "Crea tu cuenta")}</Display>
      <T style={{ color: C.chalk2 }}>{note ?? "Es la misma cuenta de la web: tus pedidos, cupones y cromos aparecen en los dos lados."}</T>

      <View style={st.tabs} accessibilityRole="tablist">
        {(["login", "register"] as const).map((m) => (
          <PressableScale key={m} onPress={() => switchTo(m)} style={[st.tab, mode === m && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}>
            <T style={[st.tabText, mode === m && { color: C.night }]}>{m === "login" ? "Ingresar" : "Crear cuenta"}</T>
          </PressableScale>
        ))}
      </View>

      {mode === "register" && (
        <Animated.View entering={reduced ? undefined : FadeIn.duration(180)}>
          <TextInput style={st.input} value={name} onChangeText={setName} placeholder="Nombre completo" placeholderTextColor={C.mute} autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} accessibilityLabel="Nombre completo" maxLength={60} />
        </Animated.View>
      )}
      <TextInput ref={emailRef} style={st.input} value={email} onChangeText={setEmail} placeholder="Correo" placeholderTextColor={C.mute} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => passRef.current?.focus()} accessibilityLabel="Correo" />
      <TextInput ref={passRef} style={st.input} value={password} onChangeText={setPassword} placeholder={mode === "register" ? "Contraseña (mínimo 8 caracteres)" : "Contraseña"} placeholderTextColor={C.mute} secureTextEntry autoComplete={mode === "register" ? "new-password" : "password"} textContentType={mode === "register" ? "newPassword" : "password"} onSubmitEditing={submit} accessibilityLabel="Contraseña" />
      {error ? (
        <T style={{ color: C.danger }} accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : null}
      <Button label={mode === "login" ? "Ingresar" : "Crear mi cuenta"} onPress={submit} loading={busy} />
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: "row", backgroundColor: C.night2, borderRadius: R.pill, padding: 4, borderWidth: 1, borderColor: C.line },
  tab: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: R.pill },
  tabOn: { backgroundColor: C.chalk },
  tabText: { fontFamily: F.bold, color: C.chalk2 },
  input: { backgroundColor: C.night2, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: S.md, minHeight: 52, color: C.chalk, fontFamily: F.body, fontSize: 16 },
});
