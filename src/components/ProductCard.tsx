import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { Product } from "@/lib/api";
import { formatCOP } from "@/lib/format";
import { C, F, R } from "@/theme";
import { PressableScale, T } from "./ui";

export default function ProductCard({ p, width }: { p: Product; width: number }) {
  return (
    <PressableScale
      style={{ width }}
      onPress={() => router.push({ pathname: "/producto/[slug]", params: { slug: p.slug } })}
      accessibilityRole="link"
      accessibilityLabel={`${p.name}, ${formatCOP(p.price)}`}
    >
      <View style={st.media}>
        <Image source={p.image} style={StyleSheet.absoluteFill} contentFit="contain" transition={180} cachePolicy="memory-disk" />
        {p.isNew && <T style={st.badge}>Nuevo</T>}
      </View>
      <T style={st.name} numberOfLines={1}>
        {p.name}
      </T>
      <View style={st.row}>
        <T style={st.price}>{formatCOP(p.price)}</T>
        {p.compareAt ? <T style={st.compare}>{formatCOP(p.compareAt)}</T> : null}
      </View>
      <T style={st.sub} numberOfLines={1}>
        {p.subtitle}
      </T>
    </PressableScale>
  );
}

const st = StyleSheet.create({
  media: { aspectRatio: 1, borderRadius: R.md, backgroundColor: C.night2, overflow: "hidden", borderWidth: 1, borderColor: C.line },
  badge: { position: "absolute", top: 10, left: 10, backgroundColor: C.chalk, color: C.night, fontFamily: F.bold, fontSize: 11, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: "hidden" },
  name: { fontFamily: F.semibold, marginTop: 10, fontSize: 14 },
  row: { flexDirection: "row", gap: 8, alignItems: "baseline" },
  price: { fontFamily: F.bold, fontSize: 14 },
  compare: { fontSize: 12, color: C.mute, textDecorationLine: "line-through" },
  sub: { fontSize: 12, color: C.mute },
});
