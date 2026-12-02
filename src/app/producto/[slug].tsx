import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CartButton from "@/components/CartButton";
import { Button, Chip, Display, ErrorView, Eyebrow, Loading, PressableScale, T } from "@/components/ui";
import { getProduct } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { useCart } from "@/lib/cart";
import { JERSEY_SLUG } from "@/lib/design";
import { formatCOP } from "@/lib/format";
import { C, F, R, S } from "@/theme";

export default function Producto() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload: load } = useFetch(slug, () => getProduct(slug));
  const [pick, setPick] = useState<{ slug: string; size: string } | null>(null);
  const [added, setAdded] = useState<string | null>(null); // slug del último agregado (se reinicia al cambiar de color)
  const cart = useCart();

  if (error) return <ErrorView message={error} onRetry={load} />;
  if (!data || loading) return <Loading />;
  const p = data;
  // la talla elegida es de este producto; si solo hay una disponible, queda elegida sola
  const avail = p.sizes.filter((s) => s.inStock);
  const size = pick?.slug === slug ? pick.size : avail.length === 1 ? avail[0].size : null;
  const setSize = (s: string) => setPick({ slug, size: s });

  const rating = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;
  const soldOut = p.sizes.every((s) => !s.inStock);
  const isJersey = p.slug === JERSEY_SLUG;

  function addToCart() {
    if (!size) return;
    cart.add({ productId: p.id, slug: p.slug, name: p.name, image: p.image, color: p.color?.name ?? p.subtitle, size, price: p.price });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAdded(p.slug);
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={[st.media, { paddingTop: insets.top + 40 }]}>
          <Animated.View entering={ZoomIn.duration(320)}>
            <Image source={p.image} style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" transition={200} />
          </Animated.View>
        </View>
        <Animated.View entering={FadeInDown.delay(80).duration(300)} style={st.pad}>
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
        </Animated.View>
      </ScrollView>
      <CartButton style={{ position: "absolute", right: 16, top: insets.top + 6 }} />

      <View style={[st.bar, { paddingBottom: insets.bottom + S.md }]}>
        {isJersey ? (
          <Button label="Personalizar camiseta" onPress={() => router.push("/personaliza")} />
        ) : added === p.slug ? (
          <Animated.View entering={ZoomIn.duration(200)} style={{ flexDirection: "row", gap: S.sm }}>
            <Button label="Ver carrito" style={{ flex: 1 }} onPress={() => router.push("/carrito")} />
            <Button label="+1" kind="ghost" onPress={addToCart} disabled={!size} />
          </Animated.View>
        ) : (
          <Button label={soldOut ? "Agotado" : size ? `Agregar talla ${size} al carrito` : "Elige una talla"} disabled={soldOut || !size} onPress={addToCart} />
        )}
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
