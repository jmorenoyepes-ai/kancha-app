import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Display, Eyebrow, PressableScale, T } from "@/components/ui";
import { getGames } from "@/lib/api";
import { GAMES, goalText, HAS_LIGHT, type GameId } from "@/lib/games";
import { useFetch } from "@/lib/useFetch";
import { C, F, R, S } from "@/theme";

const HOW: Record<GameId, string> = {
  penaltis: "Apunta, carga la potencia y suelta. El arquero aprende hacia dónde pateas: no repitas la esquina.",
  portero: "Arrastra el dedo para mover los guantes. Cada remate llega más rápido y con más efecto.",
  tanda: "Elige fácil, medio, difícil o imposible. Una moneda decide quién empieza; pateas y atajas por turnos, cinco cada uno y muerte súbita si empatan.",
};
const ART: Record<GameId, number> = { penaltis: require("@/../assets/games/balon.png"), portero: require("@/../assets/games/guante-palma.png"), tanda: require("@/../assets/games/balon.png") };

export default function Juegos() {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { data, reload: load } = useFetch("juegos", getGames);
  const games = data?.games ?? null;
  const [refreshing, setRefreshing] = useState(false);

  return (
    <ScrollView
      style={{ backgroundColor: C.night }}
      contentContainerStyle={{ paddingTop: insets.top + S.md, padding: S.md, paddingBottom: S.xl * 2, gap: S.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.chalk} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <View>
        <Display size={48}>Juegos</Display>
        <T style={{ color: C.chalk2, marginTop: S.xs }}>Los mismos juegos 3D de la web. Cumple la meta con tu cuenta iniciada y el cupón queda guardado.</T>
      </View>
      {(Object.keys(GAMES) as GameId[]).map((k, i) => {
        const board = games?.find((g) => g.id === k)?.leaderboard ?? [];
        return (
          <Animated.View key={k} entering={reduced ? undefined : FadeInDown.delay(i * 80).duration(380)} style={st.card}>
            <View style={st.hero}>
              <View style={{ flex: 1 }}>
                <Eyebrow>{goalText(k)}</Eyebrow>
                <Display size={36} style={{ marginTop: S.xs }}>
                  {GAMES[k].title}
                </Display>
              </View>
              <Image source={ART[k]} style={{ width: 92, height: 92 }} contentFit="contain" />
            </View>
            <View style={{ padding: S.lg, paddingTop: S.md }}>
              <View style={st.prize}>
                <T style={{ fontFamily: F.displayBlack, fontSize: 40, lineHeight: 46, color: C.gold }}>{GAMES[k].percent}%</T>
                <T style={{ color: C.chalk2, flex: 1 }}>de descuento en tu próxima compra</T>
              </View>
              <T style={{ color: C.chalk2, marginTop: S.md }}>{HOW[k]}</T>
              <Button label="Jugar en 3D" style={{ marginTop: S.lg }} onPress={() => router.push({ pathname: "/juego/[id]", params: { id: k } })} />
              {HAS_LIGHT.includes(k) && (
                <PressableScale onPress={() => router.push({ pathname: "/juego/[id]", params: { id: k, modo: "ligero" } })} style={{ alignSelf: "center", padding: S.sm, marginTop: 4 }}>
                  <T style={{ color: C.mute, fontSize: 13, textDecorationLine: "underline" }}>Versión ligera (celulares lentos)</T>
                </PressableScale>
              )}
              {board.length > 0 && (
                <View style={{ marginTop: S.md }}>
                  <T style={st.label}>Mejores de la semana</T>
                  {board.slice(0, 5).map((r, j) => (
                    <View key={j} style={st.row}>
                      <T style={{ color: j === 0 ? C.gold : C.mute, width: 24, fontFamily: F.bold }}>{j + 1}</T>
                      <T style={{ flex: 1 }}>{r.alias}</T>
                      <T style={{ fontFamily: F.bold }}>{r.score}</T>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: R.lg, backgroundColor: C.night2, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  hero: { flexDirection: "row", alignItems: "center", padding: S.lg, paddingBottom: S.md, backgroundColor: C.pitch },
  prize: { flexDirection: "row", alignItems: "center", gap: S.md },
  label: { fontFamily: F.bold, fontSize: 12, color: C.chalk2, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: S.sm },
  row: { flexDirection: "row", paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
});
