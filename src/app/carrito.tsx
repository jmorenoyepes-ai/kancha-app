import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeOut, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Display, PressableScale, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { FREE_SHIPPING_FROM, shippingFor, useCart } from "@/lib/cart";
import { useStock } from "@/lib/useStock";
import { formatCOP } from "@/lib/format";
import { C, F, R, S } from "@/theme";

export default function Carrito() {
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const { me } = useAuth();
  const { problem, canAdd, blocked } = useStock(cart.lines);
  const shipping = shippingFor(cart.subtotal);
  const missing = FREE_SHIPPING_FROM - cart.subtotal;

  if (cart.lines.length === 0) {
    return (
      <View style={[st.empty, { paddingTop: insets.top }]}>
        <Display size={40} style={{ textAlign: "center" }}>
          Tu carrito está vacío
        </Display>
        <T style={{ color: C.chalk2, textAlign: "center", marginTop: S.sm }}>Guayos, balones o tu propia camiseta: empieza por la tienda.</T>
        <Button label="Ir a la tienda" style={{ marginTop: S.lg, alignSelf: "stretch" }} onPress={() => router.navigate("/tienda")} />
        <Button label="Diseñar camiseta" kind="ghost" style={{ marginTop: S.sm, alignSelf: "stretch" }} onPress={() => router.push("/personaliza")} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 200, gap: S.md }}>
        {/* barra de envío gratis */}
        <View style={st.ship}>
          <T style={{ fontSize: 13 }}>{missing > 0 ? `Te faltan ${formatCOP(missing)} para el envío gratis` : "¡Tienes envío gratis!"}</T>
          <View style={st.track}>
            {/* barra absoluta y sin hijos: animar su ancho no mueve nada más */}
            <Animated.View style={[st.fill, { width: `${Math.min(100, (cart.subtotal / FREE_SHIPPING_FROM) * 100)}%` }, FILL]} />
          </View>
        </View>

        {cart.lines.map((l) => (
          <Animated.View key={l.key} layout={LinearTransition.duration(200)} exiting={FadeOut.duration(150)} style={st.line}>
            {l.image ? <Image source={l.image} style={st.img} contentFit="contain" /> : <View style={st.img} />}
            <View style={{ flex: 1, gap: 2 }}>
              <T style={{ fontFamily: F.semibold }} numberOfLines={2}>
                {l.name}
              </T>
              <T style={{ color: C.mute, fontSize: 12 }}>
                {l.color} · Talla {l.size}
              </T>
              {l.custom?.name || l.custom?.number ? (
                <T style={{ color: C.gold, fontSize: 12 }}>
                  {[l.custom.name, l.custom.number && `#${l.custom.number}`].filter(Boolean).join(" ")}
                </T>
              ) : null}
              {problem(l) ? (
                <T style={{ color: C.danger, fontSize: 12, fontFamily: F.semibold }} accessibilityLiveRegion="polite">
                  {problem(l)}
                </T>
              ) : null}
              <View style={st.row}>
                <View style={st.stepper}>
                  <PressableScale accessibilityLabel="Quitar uno" onPress={() => { cart.setQty(l.key, l.qty - 1); Haptics.selectionAsync(); }} style={st.step} disabled={l.qty <= 1}>
                    <T style={{ fontSize: 18, opacity: l.qty <= 1 ? 0.35 : 1 }}>−</T>
                  </PressableScale>
                  <T style={{ minWidth: 22, textAlign: "center", fontFamily: F.semibold }}>{l.qty}</T>
                  <PressableScale accessibilityLabel="Agregar uno" onPress={() => { cart.setQty(l.key, l.qty + 1); Haptics.selectionAsync(); }} style={st.step} disabled={!canAdd(l)}>
                    <T style={{ fontSize: 18, opacity: canAdd(l) ? 1 : 0.35 }}>+</T>
                  </PressableScale>
                </View>
                <T style={{ fontFamily: F.bold }}>{formatCOP(l.price * l.qty)}</T>
              </View>
            </View>
            <PressableScale accessibilityLabel={`Eliminar ${l.name}`} onPress={() => { cart.remove(l.key); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} hitSlop={8} style={st.remove}>
              <T style={{ color: C.mute }}>✕</T>
            </PressableScale>
          </Animated.View>
        ))}
      </ScrollView>

      <View style={[st.bar, { paddingBottom: insets.bottom + S.md }]}>
        <Row label="Subtotal" value={formatCOP(cart.subtotal)} />
        <Row label="Envío" value={shipping ? formatCOP(shipping) : "Gratis"} />
        <Row label="Total" value={formatCOP(cart.subtotal + shipping)} strong />
        {blocked ? <T style={{ color: C.chalk2, fontSize: 13, marginTop: S.sm }}>Revisa los productos marcados en rojo para poder pagar.</T> : null}
        <Button
          label={me ? "Ir a pagar" : "Ingresar y pagar"}
          style={{ marginTop: S.sm }}
          disabled={blocked}
          onPress={() => (me ? router.push("/checkout") : router.push({ pathname: "/ingresar", params: { volver: "checkout" } }))}
        />
      </View>
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[st.row, { paddingVertical: 2 }]}>
      <T style={{ color: strong ? C.chalk : C.chalk2, fontFamily: strong ? F.bold : F.body }}>{label}</T>
      <T style={{ fontFamily: strong ? F.bold : F.medium, fontSize: strong ? 18 : 15 }}>{value}</T>
    </View>
  );
}

const FILL = { transitionProperty: "width", transitionDuration: 300 } as const;

const st = StyleSheet.create({
  empty: { flex: 1, backgroundColor: C.night, justifyContent: "center", padding: S.lg },
  ship: { padding: S.md, borderRadius: R.md, backgroundColor: C.night2, gap: S.sm },
  track: { height: 6, borderRadius: 3, backgroundColor: C.night3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: C.lime },
  line: { flexDirection: "row", gap: S.md, padding: S.sm, paddingRight: S.md, borderRadius: R.md, backgroundColor: C.night2 },
  img: { width: 84, height: 84, borderRadius: R.sm, backgroundColor: C.night3 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepper: { flexDirection: "row", alignItems: "center", borderRadius: R.pill, borderWidth: 1, borderColor: C.line, marginTop: 6 },
  step: { width: 40, height: 36, alignItems: "center", justifyContent: "center" },
  remove: { position: "absolute", top: 8, right: 8, width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, padding: S.md, backgroundColor: C.night, borderTopWidth: 1, borderTopColor: C.line },
});
