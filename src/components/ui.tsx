import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { C, F, R, S } from "@/theme";

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
// transición CSS de Reanimated: el cambio de escala al tocar se anima solo, en el hilo de interfaz
const PRESS = { transitionProperty: "transform", transitionDuration: 120, transitionTimingFunction: EASE_OUT } as const;

export function T({ style, ...p }: TextProps) {
  return <Text {...p} style={[st.body, style]} />;
}
/** Titular con la tipografía de la marca (Big Shoulders, mayúsculas) */
export function Display({ style, size = 40, ...p }: TextProps & { size?: number }) {
  // interlineado mayor que la letra: con menos, Android recorta la parte de arriba (tildes, ¡, Ñ)
  return <Text {...p} style={[st.display, { fontSize: size, lineHeight: Math.round(size * 1.12), includeFontPadding: false }, style]} />;
}
export function Eyebrow({ style, ...p }: TextProps) {
  return <Text {...p} style={[st.eyebrow, style]} />;
}

/**
 * Pressable con respuesta inmediata al tocar: escala 0.97 en 120 ms (transición CSS de Reanimated, hilo de UI).
 * Feedback al presionar, la acción al soltar.
 */
export function PressableScale({ style, children, ...p }: Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const [down, setDown] = useState(false);
  return (
    <Pressable
      {...p}
      onPressIn={(e) => {
        setDown(true);
        p.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setDown(false);
        p.onPressOut?.(e);
      }}
      pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
    >
      <Animated.View
        style={[style, PRESS, { transform: [{ scale: down ? 0.97 : 1 }] }]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = "primary", loading, disabled, style }: { label: string; onPress?: () => void; kind?: "primary" | "ghost" | "gold"; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const bg = kind === "primary" ? C.chalk : kind === "gold" ? C.gold : "transparent";
  const fg = kind === "ghost" ? C.chalk : C.night;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[st.btn, { backgroundColor: bg, borderWidth: kind === "ghost" ? 1 : 0, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[st.btnLabel, { color: fg }]}>{label}</Text>}
    </PressableScale>
  );
}

export function Chip({ label, on, onPress, disabled, style }: { label: string; on?: boolean; onPress?: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on, disabled: !!disabled }}
      style={[st.chip, on && st.chipOn, disabled && { opacity: 0.35 }, style]}
    >
      <Text style={[st.chipLabel, on && { color: C.night }, disabled && { textDecorationLine: "line-through" }]}>{label}</Text>
    </PressableScale>
  );
}

export function Loading() {
  return (
    <View style={st.center}>
      <ActivityIndicator color={C.chalk} />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={[st.center, { padding: S.lg, gap: S.md }]}>
      <T style={{ textAlign: "center", color: C.chalk2 }}>{message}</T>
      {onRetry && <Button label="Reintentar" kind="ghost" onPress={onRetry} />}
    </View>
  );
}

export const textStyles = StyleSheet.create({
  muted: { color: C.chalk2 } as TextStyle,
});

const st = StyleSheet.create({
  body: { fontFamily: F.body, color: C.chalk, fontSize: 15, lineHeight: 22 },
  display: { fontFamily: F.display, color: C.chalk, textTransform: "uppercase", letterSpacing: 0.2 },
  eyebrow: { fontFamily: F.bold, color: C.lime, fontSize: 11, letterSpacing: 2.2, textTransform: "uppercase" },
  btn: { minHeight: 52, borderRadius: R.pill, borderColor: C.line, paddingHorizontal: S.lg, alignItems: "center", justifyContent: "center" },
  btnLabel: { fontFamily: F.display, fontSize: 18, letterSpacing: 1, textTransform: "uppercase" },
  chip: { minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: C.chalk, borderColor: C.chalk },
  chipLabel: { fontFamily: F.semibold, color: C.chalk, fontSize: 14 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.night },
});

/**
 * Bloque de carga con un pulso suave (animación CSS de Reanimated en el hilo de interfaz).
 * Con "reducir movimiento" queda quieto.
 */
const PULSE = { from: { opacity: 0.55 }, to: { opacity: 1 } };
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      style={[
        { backgroundColor: C.night2, borderRadius: R.md },
        style,
        reduced ? null : { animationName: PULSE, animationDuration: "900ms", animationIterationCount: "infinite", animationDirection: "alternate", animationTimingFunction: "ease-in-out" },
      ]}
    />
  );
}
