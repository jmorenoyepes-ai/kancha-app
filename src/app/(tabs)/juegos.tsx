import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Display, Eyebrow, T } from "@/components/ui";
import { getGames } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { GAMES, type GameId } from "@/lib/games";
import { C, F, R, S } from "@/theme";

const HOW: Record<GameId, string> = {
  penaltis: "Toca y mantén para apuntar y cargar; suelta para patear. El arquero aprende hacia dónde pateas.",
  portero: "Arrastra el dedo para mover los guantes y ataja los remates. Cada tiro llega más rápido y con más efecto.",
};

export default function Juegos() {
  const insets = useSafeAreaInsets();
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
        <Display size={44}>Juegos</Display>
        <T style={{ color: C.chalk2, marginTop: S.sm }}>Cumple la meta con tu cuenta iniciada y el cupón queda guardado para la app y la web.</T>
      </View>
      {(Object.keys(GAMES) as GameId[]).map((k) => {
        const board = games?.find((g) => g.id === k)?.leaderboard ?? [];
        return (
          <View key={k} style={st.card}>
            <Eyebrow>
              {GAMES[k].goal} {GAMES[k].unit} = {GAMES[k].percent}% de descuento
            </Eyebrow>
            <Display size={36} style={{ marginTop: S.sm }}>
              {GAMES[k].title}
            </Display>
            <T style={{ color: C.chalk2, marginTop: S.sm }}>{HOW[k]}</T>
            <Button label="Jugar" style={{ marginTop: S.lg }} onPress={() => router.push({ pathname: "/juego/[id]", params: { id: k } })} />
            {board.length > 0 && (
              <View style={{ marginTop: S.lg }}>
                <T style={st.label}>Mejores de la semana</T>
                {board.slice(0, 5).map((r, i) => (
                  <View key={i} style={st.row}>
                    <T style={{ color: C.mute, width: 22 }}>{i + 1}</T>
                    <T style={{ flex: 1 }}>{r.alias}</T>
                    <T style={{ fontFamily: F.bold }}>{r.score}</T>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { padding: S.lg, borderRadius: R.lg, backgroundColor: C.night2, borderWidth: 1, borderColor: C.line },
  label: { fontFamily: F.bold, fontSize: 12, color: C.chalk2, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: S.sm },
  row: { flexDirection: "row", paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
});
