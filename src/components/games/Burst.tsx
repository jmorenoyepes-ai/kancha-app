import { forwardRef, useImperativeHandle } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

/**
 * Ráfaga de partículas (pasto al patear, chispas al atajar). Un grupo fijo de vistas que se reutilizan;
 * todo corre en el hilo de interfaz con un solo valor de progreso. Con "reducir movimiento" no dispara.
 */
export type BurstHandle = { fire: (x: number, y: number, colors: string[], spread?: number) => void };

const N = 18;
// dirección, velocidad y tamaño fijos por partícula (ángulos repartidos con algo de azar), calculados una vez
const SEEDS = Array.from({ length: N }, (_, i) => ({ a: (i / N) * Math.PI * 2 + Math.random() * 0.5, r: 0.45 + Math.random() * 0.55, up: 0.6 + Math.random() * 0.8, size: 3 + Math.random() * 4 }));

function Particle({ i, t, ox, oy, spread, colors }: { i: number; t: SharedValue<number>; ox: SharedValue<number>; oy: SharedValue<number>; spread: SharedValue<number>; colors: SharedValue<string[]> }) {
  const seed = SEEDS[i];
  const st = useAnimatedStyle(() => {
    const p = t.get();
    const sp = spread.get();
    const x = ox.get() + Math.cos(seed.a) * seed.r * sp * p;
    const y = oy.get() + (Math.sin(seed.a) * seed.r * 0.6 - seed.up) * sp * p + 260 * p * p;
    const list = colors.get();
    return {
      opacity: p <= 0 || p >= 1 ? 0 : 1 - p,
      backgroundColor: list[i % list.length],
      transform: [{ translateX: x - seed.size / 2 }, { translateY: y - seed.size / 2 }],
    };
  });
  return <Animated.View style={[styles.p, { width: seed.size, height: seed.size, borderRadius: seed.size / 2 }, st]} />;
}

const Burst = forwardRef<BurstHandle>(function Burst(_, ref) {
  const reduced = useReducedMotion();
  const t = useSharedValue(1);
  const ox = useSharedValue(0);
  const oy = useSharedValue(0);
  const spread = useSharedValue(80);
  const colors = useSharedValue<string[]>(["#ffffff"]);
  useImperativeHandle(
    ref,
    () => ({
      fire(x, y, c, s = 80) {
        if (reduced) return;
        ox.set(x);
        oy.set(y);
        spread.set(s);
        colors.set(c);
        t.set(0);
        t.set(withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) }));
      },
    }),
    [reduced, ox, oy, spread, colors, t],
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: N }, (_, i) => (
        <Particle key={i} i={i} t={t} ox={ox} oy={oy} spread={spread} colors={colors} />
      ))}
    </View>
  );
});
export default Burst;

const styles = StyleSheet.create({ p: { position: "absolute", left: 0, top: 0 } });
