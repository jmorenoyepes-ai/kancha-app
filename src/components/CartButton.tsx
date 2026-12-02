import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { PressableScale, T } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { C, F, R } from "@/theme";

/** Botón del carrito con contador; el número entra con un pequeño salto cada vez que cambia */
export default function CartButton({ style }: { style?: object }) {
  const { count } = useCart();
  return (
    <PressableScale onPress={() => router.push("/carrito")} accessibilityLabel={`Carrito, ${count} productos`} hitSlop={6} style={[st.btn, style]}>
      <View style={st.bag}>
        <View style={st.handle} />
      </View>
      {count > 0 && (
        <Animated.View key={count} entering={ZoomIn.duration(220)} style={st.badge}>
          <T style={st.badgeText}>{count > 9 ? "9+" : count}</T>
        </Animated.View>
      )}
    </PressableScale>
  );
}

// bolsa dibujada con dos formas simples (sin librería de íconos)
const st = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(7,16,11,0.7)", alignItems: "center", justifyContent: "center" },
  bag: { width: 18, height: 16, borderWidth: 2, borderColor: C.chalk, borderRadius: 3, marginTop: 4 },
  handle: { position: "absolute", top: -8, left: 3, width: 8, height: 8, borderWidth: 2, borderBottomWidth: 0, borderColor: C.chalk, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  badge: { position: "absolute", top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  badgeText: { color: C.night, fontFamily: F.bold, fontSize: 11, lineHeight: 14 },
});
