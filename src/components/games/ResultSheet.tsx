import { router } from "expo-router";
import { Modal, StyleSheet, View } from "react-native";
import { Button, Display, Eyebrow, T } from "@/components/ui";
import type { FinishResult } from "@/lib/gameSession";
import { C, F, R, S } from "@/theme";

/** Resultado de la partida: cupón ganado, o por qué no hubo cupón (sin sesión, ya ganó hoy, sin red) */
export default function ResultSheet({ open, title, score, unit, goal, result, sending, onRetry }: { open: boolean; title: string; score: number; unit: string; goal: number; result: FinishResult | null; sending: boolean; onRetry: () => void }) {
  const won = score >= goal;
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => router.back()}>
      <View style={st.scrim}>
        <View style={st.card}>
          <Eyebrow>{title}</Eyebrow>
          <Display size={52} style={{ marginTop: S.sm, color: won ? C.lime : C.chalk }}>
            {won ? "¡Ganaste!" : "Fin del partido"}
          </Display>
          <T style={{ color: C.chalk2, marginTop: 4 }}>
            {score} {unit} · meta {goal}
          </T>

          <View style={{ marginTop: S.lg, minHeight: 56, justifyContent: "center" }}>
            {sending ? (
              <T style={{ color: C.mute }}>Registrando la partida…</T>
            ) : result?.coupon ? (
              <View style={st.coupon}>
                <T style={{ color: C.night, fontFamily: F.semibold, fontSize: 12, textTransform: "uppercase", letterSpacing: 1.2 }}>Tu cupón · {result.coupon.percent}% de descuento</T>
                <T selectable style={{ color: C.night, fontFamily: F.displayBlack, fontSize: 34, letterSpacing: 2 }}>
                  {result.coupon.code}
                </T>
                <T style={{ color: C.night, fontSize: 12 }}>Ya quedó en tu cuenta. Úsalo en la web antes de 7 días.</T>
              </View>
            ) : result?.reason === "login" ? (
              <T style={{ color: C.chalk }}>Cumpliste la meta, pero sin sesión iniciada no podemos guardarte el cupón. Ingresa y vuelve a ganarlo.</T>
            ) : result?.reason === "cooldown" ? (
              <T style={{ color: C.chalk }}>Ya ganaste un cupón de este juego en las últimas 24 horas. Vuelve mañana por otro.</T>
            ) : result?.error ? (
              <T style={{ color: C.danger }}>{result.error}</T>
            ) : (
              <T style={{ color: C.chalk2 }}>Te faltaron {Math.max(0, goal - score)}. La práctica hace al jugador.</T>
            )}
            {result?.sticker ? <T style={{ color: C.gold, marginTop: S.sm }}>+ Ganaste un cromo para tu álbum.</T> : null}
          </View>

          <View style={{ gap: S.sm, marginTop: S.lg }}>
            <Button label="Jugar otra vez" onPress={onRetry} disabled={sending} />
            {result?.reason === "login" ? <Button label="Iniciar sesión" kind="ghost" onPress={() => router.replace("/cuenta")} /> : <Button label="Salir" kind="ghost" onPress={() => router.back()} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(4,8,6,0.78)", justifyContent: "flex-end", padding: S.md },
  card: { backgroundColor: C.night2, borderRadius: R.lg, padding: S.lg, paddingBottom: S.lg + 8, borderWidth: 1, borderColor: C.line },
  coupon: { backgroundColor: C.gold, borderRadius: R.md, padding: S.md, gap: 2 },
});
