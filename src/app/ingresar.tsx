import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthForm } from "@/components/AuthForm";
import { C, S } from "@/theme";

// Se abre antes de pagar: el pedido tiene que quedar en una cuenta para seguirlo en "Mis pedidos"
export default function Ingresar() {
  const insets = useSafeAreaInsets();
  const { volver } = useLocalSearchParams<{ volver?: string }>();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.night }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: insets.bottom + S.xl }} keyboardShouldPersistTaps="handled">
        <AuthForm
          initial="register"
          title="Antes de pagar, tu cuenta"
          note="Así tu pedido queda guardado en Mis pedidos, puedes ver su estado y número de guía, y recibes cromos del álbum. Si ya tienes cuenta en la web, ingresa con ella."
          onDone={() => (volver === "checkout" ? router.replace("/checkout") : router.back())}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
