import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CartButton from "@/components/CartButton";
import GameArt from "@/components/GameArt";
import ProductCard from "@/components/ProductCard";
import UpdateBanner from "@/components/UpdateBanner";
import { Button, Display, ErrorView, Eyebrow, PressableScale, Skeleton, T } from "@/components/ui";
import { getProduct, getProducts } from "@/lib/api";
import { JERSEY_SLUG } from "@/lib/design";
import { GAMES, goalText, type GameId } from "@/lib/games";
import { useFetch } from "@/lib/useFetch";
import { C, F, R, S } from "@/theme";

// entrada del inicio: el titular primero y lo demás lo sigue con pasos cada vez más cortos (se ve una vez al abrir)
const enter = (i: number) => FadeInDown.delay([0, 70, 130, 180, 220][i] ?? 240).duration(420);

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { data, error, reload: load } = useFetch("destacados", () => getProducts({ featured: true, limit: 10 }));
  const jersey = useFetch(JERSEY_SLUG, () => getProduct(JERSEY_SLUG)).data;
  const items = data?.items ?? null;
  const [refreshing, setRefreshing] = useState(false);
  const cardW = width * 0.46;

  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + S.md, paddingBottom: S.xl * 2 }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.chalk} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        <View style={[st.pad, st.top]}>
          <Display size={28} style={{ letterSpacing: 1.5 }}>
            KANCHA
          </Display>
          <CartButton />
        </View>
        <UpdateBanner />

        <View style={[st.pad, { marginTop: S.lg }]}>
          {/* la marca gigante y tenue detrás del titular, como en la web */}
          <T aria-hidden accessible={false} numberOfLines={1} adjustsFontSizeToFit style={st.ghost}>
            KANCHA
          </T>
          <Animated.View entering={reduced ? undefined : enter(0)}>
            <Eyebrow>Diseñado en Medellín</Eyebrow>
          </Animated.View>
          <Animated.View entering={reduced ? undefined : enter(1)}>
            <Display size={40} style={{ marginTop: S.sm }}>
              Equipamiento de fútbol
            </Display>
          </Animated.View>
          <Animated.View entering={reduced ? undefined : enter(2)}>
            <T style={[st.muted, { marginTop: S.sm, fontSize: 15, lineHeight: 22 }]}>Camisetas, guayos y balones de marca propia. Envío a toda Colombia.</T>
          </Animated.View>
          <Animated.View entering={reduced ? undefined : enter(3)} style={{ flexDirection: "row", gap: S.sm, marginTop: S.lg }}>
            <Button label="Ver la tienda" onPress={() => router.navigate("/tienda")} />
            <Button label="Jugar" kind="ghost" onPress={() => router.navigate("/juegos")} />
          </Animated.View>
        </View>

        {/* personalizador: la camiseta real de la web */}
        <Animated.View entering={reduced ? undefined : enter(4)} style={st.pad}>
          <PressableScale onPress={() => router.push("/personaliza")} accessibilityRole="link" style={st.custom}>
            <View style={{ flex: 1, padding: S.lg, paddingRight: 0 }}>
              <Eyebrow style={{ color: C.gold }}>Nuevo en la app</Eyebrow>
              <Display size={32} style={{ marginTop: S.sm }}>
                Diseña tu camiseta en 3D
              </Display>
              <T style={[st.muted, { marginTop: 4, fontSize: 13 }]}>Colores, patrón, nombre y número. Hecha en Medellín.</T>
              <T style={{ color: C.lime, fontFamily: F.bold, marginTop: S.md }}>Personalizar →</T>
            </View>
            {jersey ? <Image source={jersey.image} style={{ width: 150, height: 170 }} contentFit="contain" transition={250} /> : <View style={{ width: 150 }} />}
          </PressableScale>
        </Animated.View>

        <View style={[st.pad, st.sectionHead]}>
          <Display size={30}>Destacados</Display>
          <PressableScale onPress={() => router.navigate("/tienda")} hitSlop={8}>
            <T style={{ color: C.chalk2, fontFamily: F.semibold }}>Ver todo</T>
          </PressableScale>
        </View>
        {error ? (
          <View style={{ height: 220 }}>
            <ErrorView message={error} onRetry={load} />
          </View>
        ) : items === null ? (
          <View style={{ flexDirection: "row", gap: S.md, paddingHorizontal: S.md }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ width: cardW }}>
                <Skeleton style={{ aspectRatio: 1 }} />
                <Skeleton style={{ height: 14, width: "80%", marginTop: 10, borderRadius: 6 }} />
                <Skeleton style={{ height: 14, width: "40%", marginTop: 6, borderRadius: 6 }} />
              </View>
            ))}
          </View>
        ) : (
          // la lista entra completa como un bloque (una sola entrada por contenedor)
          <Animated.View entering={FadeIn.duration(300)}>
            <FlatList
              horizontal
              data={items}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: S.md, gap: S.md }}
              renderItem={({ item }) => <ProductCard p={item} width={cardW} />}
            />
          </Animated.View>
        )}

        <View style={[st.pad, st.sectionHead]}>
          <Display size={30}>Juega y gana cupones</Display>
        </View>
        <View style={[st.pad, { gap: S.md }]}>
          {(Object.keys(GAMES) as GameId[]).map((k) => (
            <PressableScale key={k} style={st.game} onPress={() => router.push({ pathname: "/juego/[id]", params: { id: k } })} accessibilityRole="button" accessibilityLabel={`Jugar ${GAMES[k].title}`}>
              <GameArt id={k} size={64} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.display, fontSize: 24, lineHeight: 28, textTransform: "uppercase" }}>{GAMES[k].title}</T>
                <T style={st.muted}>{goalText(k)}</T>
              </View>
              <T style={st.percent}>{GAMES[k].percent}%</T>
            </PressableScale>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: S.md },
  ghost: { position: "absolute", left: S.md, right: S.md, top: -S.md, fontFamily: F.displayBlack, fontSize: 120, lineHeight: 130, color: "rgba(242,232,213,0.05)", textAlign: "center" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  muted: { color: C.chalk2 },
  sectionHead: { marginTop: S.xl * 1.5, marginBottom: S.md, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  custom: { marginTop: S.xl, flexDirection: "row", alignItems: "center", borderRadius: R.lg, backgroundColor: C.night2, borderWidth: 1, borderColor: "rgba(227,176,75,0.35)", overflow: "hidden" },
  game: { flexDirection: "row", alignItems: "center", gap: S.md, padding: S.md, paddingRight: S.lg, borderRadius: R.lg, backgroundColor: C.pitch },
  percent: { fontFamily: F.displayBlack, fontSize: 44, lineHeight: 50, color: C.gold },
});
