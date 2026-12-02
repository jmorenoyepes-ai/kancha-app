import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Burst, { type BurstHandle } from "@/components/games/Burst";
import { Button, Display, Eyebrow, T } from "@/components/ui";
import { API_BASE } from "@/lib/api";
import { formatCOP } from "@/lib/format";
import { C, F, R, S } from "@/theme";

/** Pedido confirmado: el sello entra primero y el resto lo sigue (un solo momento de celebración, poco frecuente) */
export default function Pedido() {
  const { number, total, stickers } = useLocalSearchParams<{ number: string; total?: string; stickers?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const burst = useRef<BurstHandle>(null);

  useEffect(() => {
    // el confeti sale cuando el sello termina de entrar
    const t = setTimeout(() => burst.current?.fire(width / 2, height * 0.3, ["#e3b04b", "#8fd64a", "#f2e8d5", "#d7ff3a"], 140), 260);
    return () => clearTimeout(t);
  }, [width, height]);

  return (
    <View style={[st.root, { paddingTop: insets.top + S.xl, paddingBottom: insets.bottom + S.md }]}>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={st.seal}>
        <T style={st.check}>✓</T>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(180).duration(320)} style={{ alignItems: "center", marginTop: S.lg }}>
        <Eyebrow>Pedido confirmado</Eyebrow>
        <Display size={44} style={{ textAlign: "center", marginTop: S.sm }}>
          ¡Gracias por tu compra!
        </Display>
        <T style={{ color: C.chalk2, textAlign: "center", marginTop: S.sm }}>Te enviamos el detalle a tu correo. Puedes seguir el estado en tu cuenta.</T>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(260).duration(320)} style={st.card}>
        <Row label="Número de pedido" value={number} />
        {total ? <Row label="Total" value={formatCOP(Number(total))} /> : null}
        {Number(stickers) > 0 ? <T style={{ color: C.gold, marginTop: S.sm }}>+{stickers} cromos nuevos para tu álbum</T> : null}
      </Animated.View>
      <View style={{ marginTop: "auto", gap: S.sm, alignSelf: "stretch" }}>
        <Button label="Ver mis pedidos" onPress={() => router.replace("/cuenta")} />
        <Button label="Seguir comprando" kind="ghost" onPress={() => router.replace("/tienda")} />
        <Button label="Ver el pedido en la web" kind="ghost" onPress={() => WebBrowser.openBrowserAsync(`${API_BASE}/pedido/${number}`)} />
      </View>
      <Burst ref={burst} />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}>
      <T style={{ color: C.chalk2 }}>{label}</T>
      <T style={{ fontFamily: F.bold }}>{value}</T>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.night, alignItems: "center", paddingHorizontal: S.md },
  seal: { width: 112, height: 112, borderRadius: 56, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" },
  check: { color: C.night, fontSize: 58, lineHeight: 66, fontFamily: F.bold },
  card: { alignSelf: "stretch", marginTop: S.lg, padding: S.md, borderRadius: R.md, backgroundColor: C.night2, borderWidth: 1, borderColor: C.line },
});
