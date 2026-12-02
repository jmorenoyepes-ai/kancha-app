import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PressableScale, T } from "@/components/ui";
import { C, F, R, S } from "@/theme";

/** Barra superior de los juegos: salir, nombre del juego y marcador */
export function TopBar({ title, onClose, children }: { title: string; onClose?: () => void; children?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.bar, { paddingTop: insets.top + S.sm }]} pointerEvents="box-none">
      <PressableScale onPress={onClose ?? (() => router.back())} accessibilityLabel="Salir del juego" hitSlop={8} style={st.close}>
        <T style={{ fontSize: 20, lineHeight: 22 }}>✕</T>
      </PressableScale>
      <T style={st.title}>{title}</T>
      <View style={{ marginLeft: "auto" }}>{children}</View>
    </View>
  );
}

/** Puntos de progreso (racha o vidas) */
export function Dots({ n, filled, color, label }: { n: number; filled: number; color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={label}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={[st.dot, i < filled && { backgroundColor: color, borderColor: color }]} />
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", gap: S.sm, paddingHorizontal: S.md },
  close: { width: 44, height: 44, borderRadius: R.pill, backgroundColor: "rgba(7,16,11,0.7)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.line },
  title: { fontFamily: F.display, fontSize: 22, textTransform: "uppercase", letterSpacing: 0.5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: "rgba(242,232,213,0.4)" },
});
