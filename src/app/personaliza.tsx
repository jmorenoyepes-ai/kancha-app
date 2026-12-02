import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { Button, Chip, Display, ErrorView, Eyebrow, Loading, PressableScale, T } from "@/components/ui";
import { API_BASE, getProduct, type JerseyDesign } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { CUSTOM_NAME_FEE, CUSTOM_NUMBER_FEE, DEFAULT_DESIGN, JERSEY_SLUG, PALETTE, PATTERNS, PRESETS } from "@/lib/design";
import { formatCOP } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";
import { C, F, R, S } from "@/theme";

const STORE = "kancha_design";
type ColorKey = "base" | "secondary" | "accent";
const COLOR_LABEL: Record<ColorKey, string> = { base: "Principal", secondary: "Secundario", accent: "Detalles" };

export default function Personaliza() {
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const { data: product, error, reload } = useFetch(JERSEY_SLUG, () => getProduct(JERSEY_SLUG));
  const [cfg, setCfg] = useState<JerseyDesign>(DEFAULT_DESIGN);
  const [view, setView] = useState<"front" | "back">("front");
  const [colorKey, setColorKey] = useState<ColorKey>("base");
  const [size, setSize] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [added, setAdded] = useState(0);
  const web = useRef<{ injectJavaScript: (js: string) => void } | null>(null);

  // diseño guardado de la última vez
  useEffect(() => {
    AsyncStorage.getItem(STORE).then((raw) => raw && setCfg({ ...DEFAULT_DESIGN, ...JSON.parse(raw) }));
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(STORE, JSON.stringify(cfg)).catch(() => {});
    if (ready) web.current?.injectJavaScript(`window.kancha && window.kancha.set(${JSON.stringify(cfg)}); true;`);
  }, [cfg, ready]);
  useEffect(() => {
    if (ready) web.current?.injectJavaScript(`window.kancha && window.kancha.view(${JSON.stringify(view)}); true;`);
  }, [view, ready]);

  const set = <K extends keyof JerseyDesign>(k: K, v: JerseyDesign[K]) => {
    setCfg((c) => ({ ...c, [k]: v }));
    Haptics.selectionAsync();
  };

  function onMessage(e: WebViewMessageEvent) {
    try {
      if (JSON.parse(e.nativeEvent.data).type === "ready") setReady(true);
    } catch {}
  }

  if (error) return <ErrorView message={error} onRetry={reload} />;
  if (!product) return <Loading />;

  const price = product.price + (cfg.name ? CUSTOM_NAME_FEE : 0) + (cfg.number ? CUSTOM_NUMBER_FEE : 0);

  function add() {
    if (!size || !product) return;
    cart.add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      color: "Diseño propio",
      size,
      price,
      custom: { name: cfg.name || undefined, number: cfg.number || undefined, design: cfg },
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAdded((n) => n + 1);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.night }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* visor 3D: el mismo de la web */}
      <View style={[st.viewer, { paddingTop: insets.top }]}>
        <WebView
          ref={(r) => {
            web.current = r as unknown as { injectJavaScript: (js: string) => void } | null;
          }}
          source={{ uri: `${API_BASE}/api/v1/embed?next=${encodeURIComponent("/embed/camiseta")}` }}
          style={{ flex: 1, backgroundColor: "transparent" }}
          containerStyle={{ backgroundColor: C.night }}
          onMessage={onMessage}
          bounces={false}
          overScrollMode="never"
          androidLayerType="hardware"
          textZoom={100}
        />
        {!ready && (
          <Animated.View exiting={FadeOut.duration(250)} style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]} pointerEvents="none">
            <T style={{ color: C.chalk2 }}>Cargando la camiseta 3D…</T>
          </Animated.View>
        )}
        <View style={[st.toggle, { top: insets.top + 10 }]}>
          {(["front", "back"] as const).map((v) => (
            <PressableScale key={v} onPress={() => setView(v)} accessibilityRole="tab" accessibilityState={{ selected: view === v }} style={[st.toggleBtn, view === v && { backgroundColor: C.chalk }]}>
              <T style={{ fontFamily: F.semibold, fontSize: 13, color: view === v ? C.night : C.chalk2 }}>{v === "front" ? "Frente" : "Espalda"}</T>
            </PressableScale>
          ))}
        </View>
        <PressableScale onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={8} style={[st.back, { top: insets.top + 10 }]}>
          <T style={{ fontSize: 20, lineHeight: 24 }}>‹</T>
        </PressableScale>
      </View>

      <ScrollView style={st.panel} contentContainerStyle={{ padding: S.md, paddingBottom: 140, gap: S.lg }} keyboardShouldPersistTaps="handled">
        <View>
          <Eyebrow>Personalizador</Eyebrow>
          <Display size={34} style={{ marginTop: 4 }}>
            Diseña tu camiseta
          </Display>
          <T style={{ color: C.chalk2, fontSize: 13 }}>La fabricamos en Medellín y te llega en 7 días hábiles.</T>
        </View>

        <Group title="Empieza con una idea">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
            {PRESETS.map((p) => (
              <PressableScale key={p.name} onPress={() => { setCfg((c) => ({ ...c, ...p.cfg })); Haptics.selectionAsync(); }} style={st.preset}>
                <View style={{ flexDirection: "row" }}>
                  {[p.cfg.base, p.cfg.secondary, p.cfg.accent].map((c, i) => (
                    <View key={i} style={[st.dotSm, { backgroundColor: c, marginLeft: i ? -6 : 0 }]} />
                  ))}
                </View>
                <T style={{ fontFamily: F.semibold, fontSize: 13 }}>{p.name}</T>
              </PressableScale>
            ))}
          </ScrollView>
        </Group>

        <Group title="Colores">
          <View style={{ flexDirection: "row", gap: S.sm, marginBottom: S.sm }}>
            {(Object.keys(COLOR_LABEL) as ColorKey[]).map((k) => (
              <PressableScale key={k} onPress={() => setColorKey(k)} style={[st.colorTab, colorKey === k && { borderColor: C.chalk }]}>
                <View style={[st.dotSm, { backgroundColor: cfg[k] }]} />
                <T style={{ fontSize: 13, fontFamily: colorKey === k ? F.semibold : F.body }}>{COLOR_LABEL[k]}</T>
              </PressableScale>
            ))}
          </View>
          <View style={st.wrap}>
            {PALETTE.map((c) => (
              <PressableScale key={c} onPress={() => set(colorKey, c)} accessibilityLabel={`Color ${c}`} accessibilityState={{ selected: cfg[colorKey] === c }} style={[st.swatch, { backgroundColor: c }, cfg[colorKey] === c && st.swatchOn]}>
                <View />
              </PressableScale>
            ))}
          </View>
        </Group>

        <Group title="Patrón">
          <View style={st.wrap}>
            {PATTERNS.map((p) => (
              <Chip key={p.id} label={p.label} on={cfg.pattern === p.id} onPress={() => set("pattern", p.id)} />
            ))}
          </View>
        </Group>

        <Group title="Cuello y mangas">
          <View style={st.wrap}>
            {([["v", "Cuello en V"], ["round", "Redondo"], ["polo", "Polo"]] as const).map(([v, l]) => (
              <Chip key={v} label={l} on={cfg.collar === v} onPress={() => set("collar", v)} />
            ))}
            <Chip label="Manga corta" on={cfg.sleeves === "short"} onPress={() => set("sleeves", "short")} />
            <Chip label="Manga larga" on={cfg.sleeves === "long"} onPress={() => set("sleeves", "long")} />
            <Chip label="Estilo retro" on={cfg.retro} onPress={() => set("retro", !cfg.retro)} />
          </View>
          <T style={st.note}>El cuello y la manga larga no cambian en el modelo 3D, pero los fabricamos tal como los elijas.</T>
        </Group>

        <Group title="Nombre y número">
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <TextInput
              value={cfg.name}
              onChangeText={(t) => setCfg((c) => ({ ...c, name: t.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑÜ .'-]/g, "").slice(0, 14) }))}
              onFocus={() => setView("back")}
              placeholder="NOMBRE"
              placeholderTextColor={C.mute}
              autoCapitalize="characters"
              style={[st.input, { flex: 1 }]}
              accessibilityLabel="Nombre en la espalda"
            />
            <TextInput
              value={cfg.number}
              onChangeText={(t) => setCfg((c) => ({ ...c, number: t.replace(/\D/g, "").slice(0, 2) }))}
              onFocus={() => setView("back")}
              placeholder="10"
              placeholderTextColor={C.mute}
              keyboardType="number-pad"
              style={[st.input, { width: 80, textAlign: "center" }]}
              accessibilityLabel="Número"
            />
          </View>
          <T style={st.note}>
            Nombre +{formatCOP(CUSTOM_NAME_FEE)} · número +{formatCOP(CUSTOM_NUMBER_FEE)}
          </T>
          <View style={[st.wrap, { marginTop: S.sm }]}>
            {([["modern", "Moderno"], ["classic", "Clásico"], ["outline", "Contorno"]] as const).map(([v, l]) => (
              <Chip key={v} label={l} on={cfg.numberStyle === v} onPress={() => { set("numberStyle", v); setView("back"); }} />
            ))}
          </View>
        </Group>

        <Group title="Talla">
          <View style={st.wrap}>
            {product.sizes.map((s) => (
              <Chip key={s.sku} label={s.size} on={size === s.size} disabled={!s.inStock} onPress={() => { setSize(s.size); Haptics.selectionAsync(); }} />
            ))}
          </View>
          <PressableScale onPress={() => WebBrowser.openBrowserAsync(`${API_BASE}/ayuda/tallas`)} style={{ marginTop: S.sm, alignSelf: "flex-start" }}>
            <T style={{ color: C.gold, fontFamily: F.semibold, textDecorationLine: "underline" }}>Ver guía de tallas</T>
          </PressableScale>
        </Group>
      </ScrollView>

      <View style={[st.bar, { paddingBottom: insets.bottom + S.md }]}>
        <View>
          <T style={{ color: C.mute, fontSize: 12 }}>Total</T>
          <Animated.Text key={price} entering={FadeIn.duration(180)} style={st.price}>
            {formatCOP(price)}
          </Animated.Text>
        </View>
        <View style={{ flex: 1 }}>
          {added > 0 ? (
            <Animated.View key={added} entering={ZoomIn.duration(200)} style={{ flexDirection: "row", gap: S.sm }}>
              <Button label="Ver carrito" style={{ flex: 1 }} onPress={() => router.push("/carrito")} />
              <Button label="+1" kind="ghost" onPress={add} />
            </Animated.View>
          ) : (
            <Button label={size ? "Agregar al carrito" : "Elige tu talla"} disabled={!size} onPress={add} />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <T style={st.groupTitle}>{title}</T>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  viewer: { height: "44%", backgroundColor: C.night },
  toggle: { position: "absolute", alignSelf: "center", flexDirection: "row", padding: 4, borderRadius: R.pill, backgroundColor: "rgba(7,16,11,0.8)", borderWidth: 1, borderColor: C.line },
  toggleBtn: { minHeight: 36, paddingHorizontal: 16, borderRadius: R.pill, justifyContent: "center" },
  back: { position: "absolute", left: 12, width: 44, height: 44, borderRadius: R.pill, backgroundColor: "rgba(7,16,11,0.8)", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  panel: { flex: 1, backgroundColor: C.night2, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, marginTop: -R.lg },
  groupTitle: { fontFamily: F.bold, fontSize: 12, color: C.chalk2, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: S.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  preset: { flexDirection: "row", alignItems: "center", gap: S.sm, minHeight: 44, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: C.line },
  dotSm: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: C.night2 },
  colorTab: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: R.pill, borderWidth: 1, borderColor: C.line },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "rgba(242,232,213,0.15)" },
  swatchOn: { borderColor: C.chalk, transform: [{ scale: 1.08 }] },
  input: { minHeight: 52, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.night, paddingHorizontal: S.md, color: C.chalk, fontFamily: F.display, fontSize: 22, letterSpacing: 1 },
  note: { color: C.mute, fontSize: 12, marginTop: 6 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: S.md, paddingHorizontal: S.md, paddingTop: S.md, backgroundColor: C.night, borderTopWidth: 1, borderTopColor: C.line },
  price: { fontFamily: F.display, fontSize: 26, color: C.chalk, lineHeight: 30 },
});
