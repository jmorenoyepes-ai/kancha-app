import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ProductCard from "@/components/ProductCard";
import UpdateBanner from "@/components/UpdateBanner";
import { Button, Display, ErrorView, Eyebrow, PressableScale, T } from "@/components/ui";
import { getProducts } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { GAMES } from "@/lib/games";
import { C, F, R, S } from "@/theme";

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data, error, reload: load } = useFetch("destacados", () => getProducts({ featured: true, limit: 10 }));
  const items = data?.items ?? null;
  const [refreshing, setRefreshing] = useState(false);

  return (
    <ScrollView
      style={{ backgroundColor: C.night }}
      contentContainerStyle={{ paddingTop: insets.top + S.lg, paddingBottom: S.xl * 2 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.chalk} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <UpdateBanner />
      <View style={st.pad}>
        <Display size={28} style={{ letterSpacing: 1 }}>KANCHA</Display>
        <Eyebrow style={{ marginTop: S.xl }}>Hecho para la cancha</Eyebrow>
        <Display size={54} style={{ marginTop: S.sm }}>Juega en serio desde el celular</Display>
        <T style={[st.muted, { marginTop: S.md, fontSize: 16 }]}>Guayos, camisetas y balones con envío a toda Colombia. Y dos juegos que regalan cupones de verdad.</T>
        <Button label="Ver la tienda" style={{ marginTop: S.lg, alignSelf: "flex-start" }} onPress={() => router.navigate("/tienda")} />
      </View>

      <View style={[st.pad, st.sectionHead]}>
        <Display size={30}>Destacados</Display>
      </View>
      {error ? (
        <View style={{ height: 220 }}>
          <ErrorView message={error} onRetry={load} />
        </View>
      ) : (
        <FlatList
          horizontal
          data={items ?? []}
          keyExtractor={(p) => p.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: S.md, gap: S.md }}
          renderItem={({ item }) => <ProductCard p={item} width={width * 0.46} />}
          ListEmptyComponent={items === null ? <View style={[st.skeleton, { width: width * 0.46 }]} /> : undefined}
        />
      )}

      <View style={[st.pad, st.sectionHead]}>
        <Display size={30}>Juega y gana cupones</Display>
      </View>
      <View style={[st.pad, { gap: S.md }]}>
        {(Object.keys(GAMES) as (keyof typeof GAMES)[]).map((k) => (
          <PressableScale key={k} style={st.game} onPress={() => router.navigate("/juegos")} accessibilityRole="link">
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.display, fontSize: 26, textTransform: "uppercase" }}>{GAMES[k].title}</T>
              <T style={st.muted}>
                {GAMES[k].goal} {GAMES[k].unit}
              </T>
            </View>
            <T style={st.percent}>{GAMES[k].percent}%</T>
          </PressableScale>
        ))}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: S.md },
  muted: { color: C.chalk2 },
  sectionHead: { marginTop: S.xl * 1.5, marginBottom: S.md },
  skeleton: { aspectRatio: 0.75, borderRadius: R.md, backgroundColor: C.night2 },
  game: { flexDirection: "row", alignItems: "center", padding: S.lg, borderRadius: R.lg, backgroundColor: C.pitch },
  percent: { fontFamily: F.displayBlack, fontSize: 44, lineHeight: 46, color: C.gold },
});
