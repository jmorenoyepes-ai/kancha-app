import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { Image } from "expo-image";
import { Button, Display, PressableScale, T } from "@/components/ui";
import { API_BASE, getApiToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { GAMES, type GameId } from "@/lib/games";
import { C, R, S } from "@/theme";

type Msg = { type: "ready" | "close" | "login" | "event" | "finish"; event?: string; coupon?: { code: string; percent: number } | null };

// vibración por cada evento del juego (una por evento, siempre junto a lo que se ve en pantalla)
const HAPTIC: Record<string, () => void> = {
  gol: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  save: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  atajada: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  palo: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
  goal: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};

/**
 * El juego 3D de la web (mismo código, modelos y sonidos) dentro de la app.
 * Se abre por /api/v1/embed con el token de la sesión, así el cupón queda en la cuenta.
 */
export default function WebGame({ game, onLight }: { game: GameId; onLight?: () => void }) {
  const insets = useSafeAreaInsets();
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const token = getApiToken();
  const body = `next=${encodeURIComponent(`/juegos/${game}`)}${token ? `&token=${encodeURIComponent(token)}` : ""}`;

  function onMessage(e: WebViewMessageEvent) {
    let m: Msg;
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (m.type === "event" && m.event) HAPTIC[m.event]?.();
    if (m.type === "finish") {
      if (m.coupon) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refresh();
    }
    if (m.type === "close") router.back();
    if (m.type === "login") router.replace("/cuenta");
  }

  if (failed) {
    return (
      <View style={[st.center, { paddingTop: insets.top }]}>
        <Display size={36} style={{ textAlign: "center" }}>
          Sin conexión
        </Display>
        <T style={{ color: C.chalk2, textAlign: "center", marginTop: S.sm }}>
          {onLight ? "El juego 3D necesita internet. Puedes jugar la versión ligera mientras tanto (sin cupón)." : "Este juego necesita internet. Revisa tu conexión y vuelve a intentar."}
        </T>
        {onLight && <Button label="Jugar versión ligera" style={{ marginTop: S.lg, alignSelf: "stretch" }} onPress={onLight} />}
        <Button label="Reintentar" kind="ghost" style={{ marginTop: S.sm, alignSelf: "stretch" }} onPress={() => setFailed(false)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.night, paddingTop: insets.top }}>
      <WebView
        source={{ uri: `${API_BASE}/api/v1/embed`, method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } }}
        style={{ flex: 1, backgroundColor: C.night }}
        containerStyle={{ backgroundColor: C.night }}
        onMessage={onMessage}
        onLoadEnd={() => setLoading(false)}
        onError={() => setFailed(true)}
        onHttpError={(e) => e.nativeEvent.statusCode >= 500 && setFailed(true)}
        // los enlaces que salen de la web del juego se abren en el navegador
        onShouldStartLoadWithRequest={(r) => {
          if (r.url.startsWith(API_BASE) || r.url.startsWith("about:")) return true;
          if (r.url.startsWith("http")) WebBrowser.openBrowserAsync(r.url);
          else Linking.openURL(r.url).catch(() => {});
          return false;
        }}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        bounces={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        textZoom={100}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
      />

      {/* pantalla de carga mientras llega el estadio 3D */}
      {loading && (
        <Animated.View exiting={FadeOut.duration(250)} style={[StyleSheet.absoluteFill, st.center, { paddingTop: insets.top }]}>
          <Image source={require("@/../assets/games/balon.png")} style={{ width: 96, height: 96 }} contentFit="contain" />
          <Display size={34} style={{ marginTop: S.lg, textAlign: "center" }}>
            {GAMES[game].title}
          </Display>
          <T style={{ color: C.chalk2, marginTop: S.xs }}>Preparando el estadio…</T>
        </Animated.View>
      )}

      <PressableScale onPress={() => router.back()} accessibilityLabel="Salir del juego" hitSlop={8} style={[st.close, { top: insets.top + 6 }]}>
        <T style={{ fontSize: 20, lineHeight: 24 }}>✕</T>
      </PressableScale>
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: S.lg, backgroundColor: C.night },
  close: { position: "absolute", left: 12, width: 44, height: 44, borderRadius: R.pill, backgroundColor: "rgba(7,16,11,0.75)", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
});
