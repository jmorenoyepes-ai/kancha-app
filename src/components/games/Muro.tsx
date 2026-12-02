/* eslint-disable react-hooks/refs -- las funciones del gesto (Gesture.Pan) corren al tocar, no durante el render; el linter no lo distingue */
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeOut, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Display, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useGameSession } from "@/lib/gameSession";
import { GAMES } from "@/lib/games";
import { C, F, R, S } from "@/theme";
import Burst, { type BurstHandle } from "./Burst";
import { Dots, TopBar } from "./Hud";
import Pitch from "./Pitch";
import ResultSheet from "./ResultSheet";
import { GOAL_H, GOAL_W, clamp, lerp, makeCam, project, unproject } from "./view";

const RULES = GAMES.portero;
const LIVES = 3;
const PLANE = 0.6; // plano de los guantes (frente al arco)
const BALL = 64;
const FINGER = 56; // los guantes quedan un poco por encima del dedo para que se vean

type V3 = { x: number; y: number; z: number };
type Shot = { from: V3; to: V3; T: number; t: number; curve: number; dip: number; resolved: boolean; saved: boolean };

// de dónde sale el próximo remate (igual que la web)
const randomFrom = (): V3 => ({ x: (Math.random() - 0.5) * 14, y: 0.11, z: -16 - Math.random() * 4 });

export default function Muro() {
  // bucle de juego imperativo (estado mutable en refs, lógica fuera del render): se excluye del React Compiler
  "use no memo";
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { refresh } = useAuth();
  const session = useGameSession("portero");

  // cámara detrás del arco, a la altura de los ojos de un arquero
  const cam = useMemo(() => {
    const c0 = makeCam(width, 0, 4.2, 1.35, GOAL_W / 2 + 0.35, PLANE);
    const s0 = c0.f / (4.2 - PLANE);
    return makeCam(width, height * 0.66 - 1.35 * s0, 4.2, 1.35, GOAL_W / 2 + 0.35, PLANE);
  }, [width, height]);
  const s0 = cam.f / (cam.camZ - PLANE);

  const g = useRef({ running: false, saves: 0, conceded: 0, shot: null as Shot | null, wait: 1, hands: { x: 0, y: 1.2 }, n: 0, next: randomFrom(), spin: 0 });
  const [ui, setUi] = useState({ saves: 0, conceded: 0, flash: "" as "" | "save" | "goal" | "miss", started: false, n: 0 });
  const [modal, setModal] = useState(false);
  const burst = useRef<BurstHandle>(null);

  const ballX = useSharedValue(0), ballY = useSharedValue(0), ballS = useSharedValue(0.2), ballR = useSharedValue(0), ballO = useSharedValue(1);
  const hX = useSharedValue(width / 2), hY = useSharedValue(height / 2), punch = useSharedValue(1);
  const pX = useSharedValue(0), pY = useSharedValue(0), pS = useSharedValue(1);
  const red = useSharedValue(0);


  function resolve(sh: Shot) {
    const s = g.current;
    sh.resolved = true;
    const bx = sh.to.x, by = sh.to.y - sh.dip;
    const dist = Math.hypot(bx - s.hands.x, by - s.hands.y);
    const inside = Math.abs(bx) < GOAL_W / 2 && by < GOAL_H;
    let e: "save" | "goal" | "miss";
    if (!inside) e = "miss";
    else if (dist < 0.55) e = "save";
    else e = "goal";
    if (e === "save") {
      sh.saved = true;
      s.saves++;
      const p = project(cam, bx, by, PLANE);
      burst.current?.fire(p.x, p.y, ["#f4f1ea", "#e3b04b", "#d7ff3a"], 70);
      if (!reduced) punch.set(withSequence(withTiming(1.18, { duration: 70 }), withTiming(1, { duration: 160 })));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (e === "goal") {
      s.conceded++;
      red.set(withSequence(withTiming(0.35, { duration: 80 }), withTiming(0, { duration: 420 })));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    setUi((u) => ({ ...u, saves: s.saves, conceded: s.conceded, flash: e, n: u.n + 1 }));
    if (s.conceded >= LIVES) {
      s.running = false;
      session.finish(s.saves).then((r) => {
        if ("coupon" in r && r.coupon) refresh();
      });
      setTimeout(() => setModal(true), 700);
    }
  }

  async function begin() {
    await session.start();
    Object.assign(g.current, { running: true, saves: 0, conceded: 0, shot: null, wait: 1.2, n: 0, next: randomFrom() });
    setUi({ saves: 0, conceded: 0, flash: "", started: true, n: 0 });
    setModal(false);
  }

  function quit() {
    const s = g.current;
    if (s.running && s.saves > 0) {
      s.running = false;
      session.finish(s.saves);
      setModal(true);
    } else router.back();
  }

  function move(x: number, y: number) {
    const w = unproject(cam, x, y - FINGER, PLANE);
    const hx = clamp(w.x, -GOAL_W / 2, GOAL_W / 2), hy = clamp(w.y, 0.2, GOAL_H + 0.2);
    g.current.hands = { x: hx, y: hy };
    const p = project(cam, hx, hy, PLANE);
    hX.set(p.x);
    hY.set(p.y);
  }

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
      last = now;
      const s = g.current;
      let ball: V3 = s.next;
      let fade = 1;

      if (s.running && !s.shot) {
        s.wait -= dt;
        if (s.wait <= 0) {
          // dificultad progresiva: más rápido, más efecto, más engaño
          const lvl = s.n;
          const T = Math.max(0.52, 1.35 - lvl * 0.045);
          const from = s.next;
          s.next = randomFrom();
          const off = Math.random() < 0.12;
          const to = { x: off ? (Math.random() < 0.5 ? -1 : 1) * (GOAL_W / 2 + 0.6) : (Math.random() - 0.5) * (GOAL_W - 0.6), y: 0.25 + Math.random() * (GOAL_H - 0.5), z: PLANE };
          const curve = (Math.random() - 0.5) * Math.min(2.4, 0.4 + lvl * 0.12);
          const dip = lvl > 5 && Math.random() < 0.3 ? 0.5 + Math.random() * 0.5 : 0;
          to.y += dip; // la caída final compensa el bote engañoso
          s.shot = { from, to, T, t: 0, curve, dip, resolved: false, saved: false };
          s.n++;
          const pf = project(cam, from.x, 0, from.z);
          burst.current?.fire(pf.x, pf.y, ["#3f8a43", "#5fae4f", "#b9a27a"], 24);
        }
      }
      if (s.shot) {
        const sh = s.shot;
        sh.t += dt;
        const t = Math.min(1, sh.t / sh.T);
        ball = { x: lerp(sh.from.x, sh.to.x, t) + Math.sin(t * Math.PI) * sh.curve, y: lerp(sh.from.y, sh.to.y, t) + Math.sin(t * Math.PI) * 0.6 - sh.dip * t * t, z: lerp(sh.from.z, sh.to.z, t) };
        const after = Math.max(0, (sh.t - sh.T) / (sh.T * 0.25));
        if (sh.resolved && after > 0) {
          if (sh.saved) {
            // rebote: sale despedido hacia la cancha
            ball.z -= after * 3.2;
            ball.y += Math.sin(after * Math.PI) * 0.8;
            ball.x += (sh.to.x - s.hands.x) * after * 2;
          } else {
            ball.z += after * 1.25;
            fade = 1 - after;
          }
        }
        if (t >= 1 && !sh.resolved) resolve(sh);
        if (sh.t / sh.T >= 1.25) {
          s.shot = null;
          s.wait = Math.max(0.35, 0.9 - s.n * 0.02);
        }
      }
      s.spin += s.shot ? dt * 800 : 0;
      const pb = project(cam, ball.x, ball.y, ball.z);
      const d = 0.22 * 2 * pb.s; // el balón se dibuja más grande que en la realidad para verlo en el celular
      ballX.set(pb.x - BALL / 2);
      ballY.set(pb.y - BALL / 2);
      ballS.set(d / BALL);
      ballR.set(s.spin);
      ballO.set(Math.max(0, fade));
      // delantero quieto en el punto del próximo remate
      const pp = project(cam, s.next.x, 0, s.next.z);
      pX.set(pp.x);
      pY.set(pp.y);
      pS.set(pp.s);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam]);

  const gesture = Gesture.Pan()
      .minDistance(0)
      .runOnJS(true)
      .onBegin((e) => move(e.x, e.y))
      .onUpdate((e) => move(e.x, e.y));

  const gW = 0.6 * s0; // cada guante (más grande que el real, igual que el balón)
  const ballSt = useAnimatedStyle(() => ({ opacity: ballO.get(), transform: [{ translateX: ballX.get() }, { translateY: ballY.get() }, { scale: ballS.get() }, { rotate: `${ballR.get()}deg` }] }));
  const glovesSt = useAnimatedStyle(() => ({ transform: [{ translateX: hX.get() - gW }, { translateY: hY.get() - gW * 0.6 }, { scale: punch.get() }] }));
  const strikerSt = useAnimatedStyle(() => ({ transform: [{ translateX: pX.get() - 0.5 * pS.get() }, { translateY: pY.get() - 3.6 * pS.get() }], width: pS.get(), height: 3.6 * pS.get() })); // a doble tamaño para que se lea a lo lejos
  const redSt = useAnimatedStyle(() => ({ opacity: red.get() }));

  return (
    <View style={{ flex: 1, backgroundColor: "#050a07" }}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill}>
          <Pitch cam={cam} width={width} height={height} side="arco" />
          {/* delantero: silueta simple con la camiseta de KANCHA */}
          <Animated.View pointerEvents="none" style={[st.striker, strikerSt]}>
            <View style={{ flex: 0.16, aspectRatio: 1, borderRadius: 99, backgroundColor: "#b98059", alignSelf: "center" }} />
            <View style={{ flex: 0.4, backgroundColor: "#f2e8d5", borderRadius: 3 }} />
            <View style={{ flex: 0.12, backgroundColor: "#1d6b3c" }} />
            <View style={{ flex: 0.32, flexDirection: "row", justifyContent: "space-between" }}>
              <View style={{ width: "38%", backgroundColor: "#f2e8d5" }} />
              <View style={{ width: "38%", backgroundColor: "#f2e8d5" }} />
            </View>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[st.ball, ballSt]}>
            <Image source={require("@/../assets/games/balon.png")} style={{ width: BALL, height: BALL }} contentFit="contain" />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: gW * 2, height: gW * 1.2, flexDirection: "row" }, glovesSt]}>
            <Image source={require("@/../assets/games/guante-palma.png")} style={{ width: gW, height: gW * 1.2, transform: [{ scaleX: -1 }] }} contentFit="contain" />
            <Image source={require("@/../assets/games/guante-palma.png")} style={{ width: gW, height: gW * 1.2 }} contentFit="contain" />
          </Animated.View>
          <Burst ref={burst} />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#9e2b3a" }, redSt]} />
        </View>
      </GestureDetector>

      <TopBar title={RULES.title} onClose={quit}>
        <Dots n={LIVES} filled={ui.conceded} color="#9e2b3a" label={`Goles recibidos: ${ui.conceded} de ${LIVES}`} />
      </TopBar>
      <View pointerEvents="none" style={[st.score, { top: insets.top + 64 }]}>
        <Display size={56}>{ui.saves}</Display>
        <T style={{ color: C.chalk2 }}> / {RULES.goal} atajadas</T>
      </View>

      {ui.flash && ui.started ? (
        <Animated.View key={ui.n} entering={ZoomIn.duration(200)} exiting={FadeOut.duration(150)} pointerEvents="none" style={[st.msgWrap, { top: height * 0.24 }]}>
          <T style={[st.msg, { color: ui.flash === "save" ? C.lime : ui.flash === "goal" ? "#ff6b6b" : C.chalk2 }]}>{ui.flash === "save" ? "¡Atajada!" : ui.flash === "goal" ? "Gol" : "Afuera"}</T>
        </Animated.View>
      ) : null}

      {!ui.started && (
        <View style={st.startWrap}>
          <View style={st.startCard}>
            <Display size={40}>Tapa el arco</Display>
            <T style={{ color: C.chalk2, marginTop: S.sm }}>
              Arrastra el dedo para mover los guantes. Ataja {RULES.goal} remates antes de recibir {LIVES} goles y ganas {RULES.percent}% de descuento. Cada remate llega más rápido y con más efecto.
            </T>
            <Button label="Empezar" style={{ marginTop: S.lg }} onPress={begin} />
          </View>
        </View>
      )}

      <ResultSheet open={modal} title={RULES.title} score={ui.saves} unit="atajadas" goal={RULES.goal} result={session.result} sending={session.sending} onRetry={begin} />
    </View>
  );
}

const st = StyleSheet.create({
  ball: { position: "absolute", left: 0, top: 0, width: BALL, height: BALL },
  striker: { position: "absolute", left: 0, top: 0 },
  score: { position: "absolute", left: 16, flexDirection: "row", alignItems: "baseline" },
  msgWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  msg: { fontFamily: F.displayBlack, fontSize: 60, lineHeight: 70, paddingTop: 6, textTransform: "uppercase", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 12 },
  startWrap: { ...StyleSheet.absoluteFill, justifyContent: "flex-end", padding: S.md, paddingBottom: S.xl * 1.5, backgroundColor: "rgba(4,8,6,0.45)" },
  startCard: { backgroundColor: C.night2, borderRadius: R.lg, padding: S.lg, borderWidth: 1, borderColor: C.line },
});
