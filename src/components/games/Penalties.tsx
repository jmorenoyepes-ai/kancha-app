/* eslint-disable react-hooks/refs, react-hooks/purity -- las funciones del gesto (Gesture.Pan) corren al tocar, no durante el render; el linter no lo distingue */
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeOut, ZoomIn, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useGameSession } from "@/lib/gameSession";
import { GAMES, penaltyKeeper } from "@/lib/games";
import { C, F } from "@/theme";
import Burst, { type BurstHandle } from "./Burst";
import { Dots, TopBar } from "./Hud";
import Pitch from "./Pitch";
import ResultSheet from "./ResultSheet";
import { GOAL_H, GOAL_W, clamp, lerp, makeCam, project, unproject } from "./view";

const RULES = GAMES.penaltis;
const SPOT = { x: 0, y: 0.11, z: 11 };
const KEEPER_Z = 0.35;
const CROSS = (SPOT.z - KEEPER_Z) / SPOT.z; // fracción del vuelo en que el balón cruza la línea del arquero
const BALL = 64; // tamaño base de la vista del balón (se escala con transform)
const FINGER = 64; // el punto de mira queda sobre el dedo para que se vea

type Phase = "aim" | "charge" | "flight" | "result";
type Outcome = "gol" | "atajada" | "afuera" | "palo" | "nubes";
type V3 = { x: number; y: number; z: number };

// mismas zonas que la web: 3 columnas × 2 alturas
const zoneOf = (x: number, y: number) => (x < -1.2 ? 0 : x > 1.2 ? 2 : 1) + (y > 1.2 ? 3 : 0);
const zoneCenter = (z: number): [number, number] => [[-2.6, 0, 2.6][z % 3], z >= 3 ? 1.8 : 0.6];

const MSG: Record<Outcome, string> = { gol: "¡GOOOL!", atajada: "¡Atajada!", afuera: "Afuera", palo: "¡Palo!", nubes: "A las nubes" };

export default function Penalties() {
  // bucle de juego imperativo (estado mutable en refs, lógica fuera del render): se excluye del React Compiler
  "use no memo";
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { refresh } = useAuth();
  const session = useGameSession("penaltis");

  // cámara 4 m detrás del punto penal; el arco con un poco de margen llena el ancho
  const cam = useMemo(() => {
    const c0 = makeCam(width, 0, 15, 1.35, GOAL_W / 2 + 0.7);
    const spotOffset = (1.35 - SPOT.y) * (c0.f / (15 - SPOT.z));
    return makeCam(width, height - insets.bottom - 120 - spotOffset, 15, 1.35, GOAL_W / 2 + 0.7);
  }, [width, height, insets.bottom]);
  const sK = cam.f / (cam.camZ - KEEPER_Z); // píxeles por metro en la línea del arquero

  const g = useRef({
    phase: "aim" as Phase,
    aim: { x: 0, y: 1.2 },
    power: 0,
    chargeT: 0,
    streak: 0,
    best: 0,
    shot: null as null | { to: V3; curve: number; T: number; t: number },
    outcome: null as Outcome | null,
    after: null as null | { from: V3; to: V3; t: number },
    keeper: { x: 0, y: 1, tx: 0, ty: 1, speed: 7, delay: 0.2, dive: 0 },
    history: [1, 1, 1, 1, 1, 1],
    spin: 0,
  });
  const [ui, setUi] = useState({ streak: 0, best: 0, message: "", phase: "aim" as Phase, n: 0 });
  const [modal, setModal] = useState(false);
  const burst = useRef<BurstHandle>(null);

  // valores que dibuja el hilo de interfaz
  const ballX = useSharedValue(0), ballY = useSharedValue(0), ballS = useSharedValue(1), ballR = useSharedValue(0);
  const shX = useSharedValue(0), shY = useSharedValue(0), shS = useSharedValue(1);
  const kX = useSharedValue(0), kY = useSharedValue(0), kRot = useSharedValue(0), kDive = useSharedValue(0);
  const aimX = useSharedValue(0), aimY = useSharedValue(0), aimOn = useSharedValue(1);
  const power = useSharedValue(0);
  const shake = useSharedValue(0);

  useEffect(() => {
    session.start();
  }, [session.start]); // eslint-disable-line react-hooks/exhaustive-deps


  function resolve(ball: V3) {
    const s = g.current;
    const k = s.keeper;
    const sh = s.shot!;
    const bx = sh.to.x, by = sh.to.y;
    const reach = penaltyKeeper(s.streak, 0).reach;
    const handY = 1.2 + (k.y - 1) * 0.9 * k.dive;
    const dist = Math.hypot(bx - k.x, by - handY);
    const insideX = Math.abs(bx) < GOAL_W / 2 - 0.05;
    const insideY = by < GOAL_H - 0.05;
    let o: Outcome;
    if (by > GOAL_H + 0.25) o = "nubes";
    else if ((Math.abs(Math.abs(bx) - GOAL_W / 2) < 0.16 && by < GOAL_H + 0.1) || (Math.abs(by - GOAL_H) < 0.14 && Math.abs(bx) < GOAL_W / 2)) o = "palo";
    else if (!insideX || !insideY) o = "afuera";
    else if (dist < reach) o = "atajada";
    else o = "gol";
    s.outcome = o;
    // a dónde sigue el balón después de cruzar la línea
    const to: V3 =
      o === "gol" ? { x: bx * 0.95, y: by * 0.6, z: -1.6 } : o === "atajada" ? { x: bx + (bx - k.x) * 2, y: by * 0.3, z: 4 } : o === "palo" ? { x: bx * 1.15, y: by, z: 5 } : { x: bx * 1.3, y: by + (o === "nubes" ? 1.5 : 0), z: -8 };
    s.after = { from: { ...ball }, to, t: 0 };

    const p = project(cam, ball.x, ball.y, ball.z);
    if (o === "gol") {
      s.streak++;
      s.best = Math.max(s.best, s.streak);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      burst.current?.fire(p.x, p.y, ["#d7ff3a", "#f2e8d5", "#e3b04b"], 70);
    } else {
      s.streak = 0;
      if (o === "atajada") burst.current?.fire(p.x, p.y, ["#f4f1ea", "#e3b04b", "#d7ff3a"], 60);
      if (o === "palo" && !reduced) shake.set(withSequence(withTiming(7, { duration: 45 }), withTiming(-6, { duration: 60 }), withTiming(3, { duration: 60 }), withTiming(0, { duration: 70 })));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    setUi((u) => ({ ...u, streak: s.streak, best: s.best, message: MSG[o], phase: "result", n: u.n + 1 }));
    s.phase = "result";
    if (s.streak >= RULES.goal) {
      session.finish(s.streak).then((r) => {
        if ("coupon" in r && r.coupon) refresh();
      });
      setTimeout(() => setModal(true), 900);
      return;
    }
    setTimeout(() => {
      s.phase = "aim";
      s.shot = null;
      s.after = null;
      s.outcome = null;
      s.keeper = { ...s.keeper, x: 0, y: 1, dive: 0 };
      aimOn.set(1);
      power.set(0);
      setUi((u) => ({ ...u, phase: "aim", message: "" }));
    }, 1500);
  }

  function aimAt(x: number, y: number) {
    const w = unproject(cam, x, y - FINGER, 0);
    g.current.aim = { x: clamp(w.x, -GOAL_W / 2 - 0.6, GOAL_W / 2 + 0.6), y: clamp(w.y, 0.15, GOAL_H + 0.5) };
  }
  function down(x: number, y: number) {
    const s = g.current;
    if (s.phase !== "aim") return;
    aimAt(x, y);
    s.phase = "charge";
    s.chargeT = 0;
    setUi((u) => ({ ...u, phase: "charge", message: "" }));
  }
  function shoot() {
    const s = g.current;
    if (s.phase !== "charge") return;
    const p = s.power;
    const diff = penaltyKeeper(s.streak, p);
    // imprecisión: más potencia = más rápido pero menos control; pasada la zona roja, el balón se eleva
    const to = { x: s.aim.x + (Math.random() - 0.5) * diff.spread * 2, y: s.aim.y + (Math.random() - 0.5) * diff.spread + (p > 0.88 ? (p - 0.88) * 9 : 0), z: 0 };
    s.shot = { to, curve: (Math.random() - 0.5) * 0.6, T: lerp(1.05, 0.48, p), t: 0 };
    s.outcome = null;
    s.after = null;
    // IA del arquero: lee el tiro o adivina según tu historial de zonas
    let tx: number, ty: number;
    if (Math.random() < diff.read) {
      tx = to.x;
      ty = to.y;
    } else {
      const total = s.history.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let pick = 0;
      for (let i = 0; i < 6; i++) {
        r -= s.history[i];
        if (r <= 0) {
          pick = i;
          break;
        }
      }
      [tx, ty] = zoneCenter(pick);
    }
    s.history[zoneOf(to.x, to.y)] += 1.5;
    s.keeper = { ...s.keeper, tx, ty, speed: diff.speed, delay: diff.delay, dive: 0 };
    s.phase = "flight";
    aimOn.set(0);
    const sp = project(cam, SPOT.x, 0, SPOT.z);
    burst.current?.fire(sp.x, sp.y, ["#3f8a43", "#5fae4f", "#2d6b33", "#b9a27a"], 90);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setUi((u) => ({ ...u, phase: "flight" }));
  }

  function quit() {
    // con goles se registra la mejor racha (puede dar cromo); sin goles no hay nada que guardar
    if (g.current.best > 0 && g.current.streak < RULES.goal) {
      session.finish(g.current.best);
      setModal(true);
    } else router.back();
  }

  function retry() {
    const s = g.current;
    Object.assign(s, { streak: 0, best: 0, phase: "aim", shot: null, after: null, outcome: null });
    s.keeper = { ...s.keeper, x: 0, y: 1, dive: 0 };
    aimOn.set(1);
    power.set(0);
    setUi({ streak: 0, best: 0, message: "", phase: "aim", n: 0 });
    setModal(false);
    session.start();
  }

  // bucle del juego: la lógica corre aquí y solo escribe valores compartidos (React no se vuelve a pintar por frame)
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
      last = now;
      const s = g.current;
      const k = s.keeper;

      if (s.phase === "charge") {
        s.chargeT += dt;
        // la barra sube y baja: soltar en el punto justo es parte del reto (igual que la web)
        s.power = 0.5 - 0.5 * Math.cos(s.chargeT * 2.6);
        power.set(s.power);
      }

      let ball: V3 = SPOT;
      if (s.shot) {
        const sh = s.shot;
        sh.t += dt;
        // el arquero reacciona tras un pequeño retraso
        if (sh.t > k.delay) {
          k.dive = Math.min(1, k.dive + dt * 3.2);
          const dx = k.tx - k.x, dy = k.ty - k.y;
          const d = Math.hypot(dx, dy);
          const step = Math.min(d, k.speed * dt);
          if (d > 1e-3) {
            k.x += (dx / d) * step;
            k.y += (dy / d) * step;
          }
        }
        const t = Math.min(sh.t / sh.T, CROSS);
        ball = { x: lerp(SPOT.x, sh.to.x, t) + Math.sin(t * Math.PI) * sh.curve, y: lerp(SPOT.y, sh.to.y, t) + Math.sin(t * Math.PI) * 0.25, z: lerp(SPOT.z, 0, t) };
        if (sh.t / sh.T >= CROSS && !s.outcome) resolve(ball);
        if (s.after) {
          const a = s.after;
          a.t = Math.min(1, a.t + dt / 0.55);
          const e = 1 - (1 - a.t) ** 3;
          ball = { x: lerp(a.from.x, a.to.x, e), y: lerp(a.from.y, a.to.y, e) + Math.sin(e * Math.PI) * 0.4, z: lerp(a.from.z, a.to.z, e) };
          if (s.outcome === "gol") ball.y = Math.max(0.11, ball.y);
        }
      }

      // balón y su sombra
      const pb = project(cam, ball.x, ball.y, ball.z);
      const ps = project(cam, ball.x, 0, ball.z);
      const d = 0.22 * 1.4 * pb.s;
      s.spin += s.shot ? dt * 900 : 0;
      ballX.set(pb.x - BALL / 2);
      ballY.set(pb.y - BALL / 2);
      ballS.set(d / BALL);
      ballR.set(s.spin);
      shX.set(ps.x - BALL / 2);
      shY.set(ps.y - BALL / 2);
      shS.set(d / BALL);

      // arquero: los guantes quedan donde la lógica calcula las manos
      const lean = clamp(k.x * 0.32, -1.25, 1.25) * k.dive;
      const handY = 1.2 + (k.y - 1) * 0.9 * k.dive;
      const L = 1.15;
      const hipX = lerp(k.x, k.x - L * Math.sin(lean), k.dive);
      const hipY = Math.max(0.35, lerp(1.0, handY - L * Math.cos(lean), k.dive));
      const pk = project(cam, hipX, hipY, KEEPER_Z);
      kX.set(pk.x);
      kY.set(pk.y);
      kRot.set(lean);
      kDive.set(k.dive);

      const pa = project(cam, s.aim.x, s.aim.y, 0);
      aimX.set(pa.x);
      aimY.set(pa.y);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam]);

  const gesture = Gesture.Pan()
      .minDistance(0)
      .runOnJS(true)
      .onBegin((e) => down(e.x, e.y))
      .onUpdate((e) => {
        const ph = g.current.phase;
        if (ph === "aim" || ph === "charge") aimAt(e.x, e.y);
      })
      .onFinalize(() => shoot());

  const stage = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const ballSt = useAnimatedStyle(() => ({ transform: [{ translateX: ballX.get() }, { translateY: ballY.get() }, { scale: ballS.get() }, { rotate: `${ballR.get()}deg` }] }));
  const shadowSt = useAnimatedStyle(() => ({ transform: [{ translateX: shX.get() }, { translateY: shY.get() }, { scaleX: shS.get() }, { scaleY: shS.get() * 0.28 }] }));
  const kW = 2.6 * sK;
  const keeperSt = useAnimatedStyle(() => ({ transform: [{ translateX: kX.get() - kW / 2 }, { translateY: kY.get() - kW / 2 }, { rotate: `${kRot.get()}rad` }] }));
  // brazos: abajo y abiertos de pie (±150°), arriba al lanzarse (±25°)
  const armL = useAnimatedStyle(() => ({ transform: [{ rotate: `${-150 + 125 * kDive.get()}deg` }] }));
  const armR = useAnimatedStyle(() => ({ transform: [{ rotate: `${150 - 125 * kDive.get()}deg` }] }));
  const aimSt = useAnimatedStyle(() => {
    const sc = 1 + power.get() * 0.6;
    return { opacity: aimOn.get(), transform: [{ translateX: aimX.get() - 22 }, { translateY: aimY.get() - 22 }, { scale: sc }] };
  });
  const powerSt = useAnimatedStyle(() => ({
    transform: [{ scaleY: power.get() }],
    backgroundColor: interpolateColor(power.get(), [0, 0.6, 0.86, 0.9], ["#26874c", "#8fd64a", "#e3b04b", "#c0392b"]),
  }));

  const m = (v: number) => v * sK; // metros → píxeles en la línea del arquero
  const c = kW / 2; // centro (cadera) dentro de la vista del arquero

  return (
    <View style={{ flex: 1, backgroundColor: "#050a07" }}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[StyleSheet.absoluteFill, stage]}>
          <Pitch cam={cam} width={width} height={height} side="penal" />

          {/* arquero hecho con formas simples: piernas, short, camiseta naranja, cabeza y brazos con los guantes reales */}
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: kW, height: kW }, keeperSt]}>
            <View style={[st.part, { left: c - m(0.22), top: c + m(0.3), width: m(0.17), height: m(0.68), backgroundColor: "#e8622c" }]} />
            <View style={[st.part, { left: c + m(0.05), top: c + m(0.3), width: m(0.17), height: m(0.68), backgroundColor: "#e8622c" }]} />
            <View style={[st.part, { left: c - m(0.26), top: c - m(0.02), width: m(0.52), height: m(0.36), backgroundColor: "#111614" }]} />
            <View style={[st.part, { left: c - m(0.28), top: c - m(0.66), width: m(0.56), height: m(0.68), backgroundColor: "#e8622c", borderRadius: m(0.12) }]} />
            <View style={[st.part, { left: c - m(0.12), top: c - m(0.92), width: m(0.24), height: m(0.26), backgroundColor: "#b98059", borderRadius: m(0.13) }]} />
            {[
              { x: -0.26, s: armL, flip: true },
              { x: 0.26, s: armR, flip: false },
            ].map((a) => (
              <Animated.View key={a.x} style={[st.part, { left: c + m(a.x) - m(0.07), top: c - m(0.58) - m(0.62), width: m(0.14), height: m(0.62), transformOrigin: "50% 100%" }, a.s]}>
                <View style={{ flex: 1, backgroundColor: "#e8622c", borderRadius: m(0.07) }} />
                <Image source={require("@/../assets/games/guante-palma.png")} style={{ position: "absolute", left: -m(0.11), top: -m(0.26), width: m(0.36), height: m(0.42), transform: a.flip ? [{ scaleX: -1 }] : undefined }} contentFit="contain" />
              </Animated.View>
            ))}
          </Animated.View>

          {/* sombra y balón */}
          <Animated.View pointerEvents="none" style={[st.ball, { backgroundColor: "rgba(0,0,0,0.45)", borderRadius: BALL / 2 }, shadowSt]} />
          <Animated.View pointerEvents="none" style={[st.ball, ballSt]}>
            <Image source={require("@/../assets/games/balon.png")} style={{ width: BALL, height: BALL }} contentFit="contain" />
          </Animated.View>

          {/* punto de mira */}
          <Animated.View pointerEvents="none" style={[st.aim, aimSt]}>
            <View style={st.aimDot} />
          </Animated.View>
          <Burst ref={burst} />
        </Animated.View>
      </GestureDetector>

      <TopBar title={RULES.title} onClose={quit}>
        <Dots n={RULES.goal} filled={ui.streak} color={C.lime} label={`Racha: ${ui.streak} de ${RULES.goal}`} />
      </TopBar>

      {/* barra de potencia con la zona roja marcada */}
      <View pointerEvents="none" style={[st.powerWrap, { top: insets.top + 90 }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: "50% 100%", borderRadius: 8 }, powerSt]} />
        <View style={[st.redLine, { bottom: `${88}%` }]} />
      </View>

      {ui.message ? (
        <Animated.View key={ui.n} entering={ZoomIn.duration(220)} exiting={FadeOut.duration(150)} pointerEvents="none" style={[st.msgWrap, { top: height * 0.2 }]}>
          <T style={[st.msg, { color: ui.message === MSG.gol ? C.lime : C.chalk }]}>{ui.message}</T>
          {ui.message === MSG.gol && ui.streak < RULES.goal ? <T style={{ color: C.chalk2, textAlign: "center" }}>Llevas {ui.streak} seguidos</T> : null}
        </Animated.View>
      ) : null}

      <View pointerEvents="none" style={[st.help, { bottom: insets.bottom + 18 }]}>
        <T style={{ color: C.chalk2, textAlign: "center" }}>
          {ui.phase === "aim" ? "Toca y mantén: el punto de mira sigue tu dedo" : ui.phase === "charge" ? "Suelta para patear · evita la zona roja" : " "}
        </T>
        <T style={{ color: C.mute, fontSize: 12, textAlign: "center", marginTop: 2 }}>
          Mejor racha: {ui.best} · Meta: {RULES.goal} seguidos = {RULES.percent}%
        </T>
      </View>

      <ResultSheet open={modal} title={RULES.title} score={Math.max(ui.best, ui.streak)} unit="goles seguidos" goal={RULES.goal} result={session.result} sending={session.sending} onRetry={retry} />
    </View>
  );
}

const st = StyleSheet.create({
  part: { position: "absolute", borderRadius: 6 },
  ball: { position: "absolute", left: 0, top: 0, width: BALL, height: BALL },
  aim: { position: "absolute", left: 0, top: 0, width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: "#d7ff3a", alignItems: "center", justifyContent: "center" },
  aimDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#d7ff3a" },
  powerWrap: { position: "absolute", right: 16, width: 16, height: 170, borderRadius: 8, borderWidth: 1, borderColor: "rgba(242,232,213,0.3)", backgroundColor: "rgba(7,16,11,0.6)", overflow: "hidden" },
  redLine: { position: "absolute", left: 0, right: 0, height: 2, backgroundColor: "#c0392b" },
  msgWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  msg: { fontFamily: F.displayBlack, fontSize: 64, lineHeight: 74, paddingTop: 6, textTransform: "uppercase", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 12 },
  help: { position: "absolute", left: 16, right: 16 },
});
