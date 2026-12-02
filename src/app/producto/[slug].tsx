import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Chip, Display, ErrorView, Eyebrow, Loading, PressableScale, T } from "@/components/ui";
import { getProduct } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { formatCOP } from "@/lib/format";
import { C, F, R, S } from "@/theme";

export default function Producto() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload: load } = useFetch(slug, () => getProduct(slug));
  const [pick, setPick] = useState<{ slug: string; size: string } | null>(null);

  if (error) return <ErrorView message={error} onRetry={load} />;
  if (!data || loading) return <Loading />;
  const p = data;
  // la talla elegida es de este producto; si solo hay una disponible, queda elegida sola
  const avail = p.sizes.filter((s) => s.inStock);
  const size = pick?.slug === slug ? pick.size : avail.length === 1 ? avail[0].size : null;
  const setSize = (s: string) => setPick({ slug, size: s });

  const rating = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;
  const soldOut = p.sizes.every((s) => !s.inStock);

  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={[st.media, { paddingTop: insets.top + 40 }]}>
          <Image source={p.image} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" transition={200} />
        </View>
        <View style={st.pad}>
          <Eyebrow>
            {p.line} · {p.subtitle}
          </Eyebrow>
          <Display size={40} style={{ marginTop: S.sm }}>
            {p.name}
          </Display>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: S.sm, marginTop: S.sm }}>
            <T style={st.price}>{formatCOP(p.price)}</T>
            {p.compareAt ? <T style={st.compare}>{formatCOP(p.compareAt)}</T> : null}
          </View>
          {p.reviews.length > 0 && (
            <T style={{ color: C.chalk2, marginTop: 4 }}>
              {"★".repeat(Math.round(rating))} {rating.toFixed(1)} · {p.reviews.length} reseñas
            </T>
          )}

          {p.colorways.length > 0 && (
            <View style={st.block}>
              <T style={st.label}>Otros colores</T>
              <View style={st.wrap}>
                {p.colorways.map((c) => (
                  <PressableScale key={c.slug} onPress={() => router.replace({ pathname: "/producto/[slug]", params: { slug: c.slug } })} accessibilityLabel={c.colorName ?? c.slug} style={[st.swatch, { backgroundColor: c.colorHex ?? C.night3 }]}>
                    <View />
                  </PressableScale>
                ))}
              </View>
            </View>
          )}

          <View style={st.block}>
            <T style={st.label}>Talla</T>
            <View style={st.wrap}>
              {p.sizes.map((s) => (
                <Chip
                  key={s.sku}
                  label={s.size}
                  on={size === s.size}
                  disabled={!s.inStock}
                  onPress={() => {
                    setSize(s.size);
                    Haptics.selectionAsync();
                  }}
                />
              ))}
            </View>
          </View>

          <T style={[st.block, { color: C.chalk2, fontSize: 16, lineHeight: 24 }]}>{p.description}</T>
          {p.features.length > 0 && (
            <View style={{ marginTop: S.md, gap: 6 }}>
              {p.features.map((f) => (
                <T key={f} style={{ color: C.chalk }}>
                  — {f}
                </T>
              ))}
            </View>
          )}

          {p.reviews.length > 0 && (
            <View style={st.block}>
              <Display size={26}>Reseñas</Display>
              {p.reviews.slice(0, 5).map((r, i) => (
                <View key={i} style={st.review}>
                  <T style={{ fontFamily: F.semibold }}>
                    {"★".repeat(r.rating)} {r.title}
                  </T>
                  <T style={{ color: C.chalk2, marginTop: 4 }}>{r.body}</T>
                  <T style={{ color: C.mute, fontSize: 12, marginTop: 6 }}>{r.author}</T>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[st.bar, { paddingBottom: insets.bottom + S.md }]}>
        <Button
          label={soldOut ? "Agotado" : size ? `Comprar talla ${size}` : "Elige una talla"}
          disabled={soldOut || !size}
          onPress={() => WebBrowser.openBrowserAsync(`${p.url}?talla=${encodeURIComponent(size ?? "")}`)}
        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  media: { backgroundColor: C.night2, paddingHorizontal: S.lg, paddingBottom: S.md, borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg },
  pad: { padding: S.md, paddingTop: S.lg },
  price: { fontFamily: F.bold, fontSize: 22 },
  compare: { color: C.mute, textDecorationLine: "line-through" },
  block: { marginTop: S.xl },
  label: { fontFamily: F.bold, fontSize: 13, color: C.chalk2, marginBottom: S.sm, textTransform: "uppercase", letterSpacing: 1.2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: C.line },
  review: { marginTop: S.md, padding: S.md, borderRadius: R.md, backgroundColor: C.night2 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: S.md, paddingTop: S.md, backgroundColor: C.night, borderTopWidth: 1, borderTopColor: C.line },
});
