import { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { GOAL_H, GOAL_W, project, type Cam } from "./view";

type P = { x: number; y: number; z: number };

/** Segmento de recta entre dos puntos del mundo (una vista girada: sin SVG ni canvas) */
function Seg({ cam, a, b, w = 2, color = "rgba(242,232,213,0.75)" }: { cam: Cam; a: P; b: P; w?: number; color?: string }) {
  // los puntos detrás de la cámara se acercan hasta quedar delante
  const lim = cam.camZ - 1;
  const pa = project(cam, a.x, a.y, Math.min(a.z, lim));
  const pb = project(cam, b.x, b.y, Math.min(b.z, lim));
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy);
  return (
    <View
      style={{
        position: "absolute",
        left: (pa.x + pb.x) / 2 - len / 2,
        top: (pa.y + pb.y) / 2 - w / 2,
        width: len,
        height: w,
        backgroundColor: color,
        borderRadius: w / 2,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }}
    />
  );
}

/**
 * Cancha nocturna en perspectiva: tribuna con público, franjas de corte de pasto, líneas del área y arco con red.
 * `side` indica hacia dónde mira la cámara: "penal" (desde el punto penal hacia el arco) o "arco" (desde el arco hacia la cancha).
 */
function Pitch({ cam, height, side }: { cam: Cam; width: number; height: number; side: "penal" | "arco" }) {
  const dir = side === "penal" ? 1 : -1; // el área crece hacia la cámara (penal) o hacia el fondo (arco)
  const goalZ = side === "penal" ? 0 : 0.6;

  const crowd = useMemo(() => {
    const cols = ["#f2e8d5", "#e3b04b", "#8fd64a", "#7a1f2b", "#3b5a8a", "#d7ff3a"];
    return Array.from({ length: 140 }, (_, i) => ({ l: Math.random(), t: Math.random(), c: cols[i % cols.length], s: 2 + Math.random() * 3 }));
  }, []);

  // franjas de pasto cada 4 m de profundidad, desde el fondo hasta la cámara
  const stripes = useMemo(() => {
    const out: { top: number; h: number; dark: boolean }[] = [];
    for (let z = -60, i = 0; z < cam.camZ - 1; z += 4, i++) {
      const a = project(cam, 0, 0, z).y;
      const b = project(cam, 0, 0, Math.min(z + 4, cam.camZ - 1)).y;
      out.push({ top: a, h: b - a + 1, dark: i % 2 === 0 });
    }
    return out;
  }, [cam]);

  const far = project(cam, 0, 0, -60).y;
  const g = goalZ;
  const hw = GOAL_W / 2;
  const netZ = g - 1.8; // fondo de la red, 1,8 m detrás de la línea de meta
  const netLines = useMemo(() => {
    const v: number[] = [];
    for (let x = -hw; x <= hw + 0.01; x += 0.61) v.push(x);
    const h: number[] = [];
    for (let y = 0.4; y < GOAL_H; y += 0.4) h.push(y);
    return { v, h };
  }, [hw]);
  const net = "rgba(242,232,213,0.16)";

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      {/* cielo y tribuna */}
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: far, backgroundColor: "#050a07" }} />
      <View style={{ position: "absolute", left: 0, right: 0, top: far * 0.35, height: far * 0.65, backgroundColor: "#0b140e" }}>
        {crowd.map((p, i) => (
          <View key={i} style={{ position: "absolute", left: `${p.l * 100}%`, top: `${p.t * 100}%`, width: p.s, height: p.s, borderRadius: p.s, backgroundColor: p.c, opacity: 0.35 }} />
        ))}
      </View>
      {/* pasto */}
      <View style={{ position: "absolute", left: 0, right: 0, top: far, bottom: 0, backgroundColor: "#1d6b3c" }} />
      {stripes.map((s, i) => (
        <View key={i} style={{ position: "absolute", left: 0, right: 0, top: s.top, height: Math.min(s.h, height), backgroundColor: s.dark ? "#1a6237" : "#21753f" }} />
      ))}
      {/* líneas: línea de meta, área chica, área grande y punto penal */}
      <Seg cam={cam} a={{ x: -40, y: 0, z: g }} b={{ x: 40, y: 0, z: g }} />
      <Seg cam={cam} a={{ x: -9.16, y: 0, z: g }} b={{ x: -9.16, y: 0, z: g + dir * 5.5 }} />
      <Seg cam={cam} a={{ x: 9.16, y: 0, z: g }} b={{ x: 9.16, y: 0, z: g + dir * 5.5 }} />
      <Seg cam={cam} a={{ x: -9.16, y: 0, z: g + dir * 5.5 }} b={{ x: 9.16, y: 0, z: g + dir * 5.5 }} />
      <Seg cam={cam} a={{ x: -20.16, y: 0, z: g }} b={{ x: -20.16, y: 0, z: g + dir * 16.5 }} />
      <Seg cam={cam} a={{ x: 20.16, y: 0, z: g }} b={{ x: 20.16, y: 0, z: g + dir * 16.5 }} />
      {side === "arco" && <Seg cam={cam} a={{ x: -20.16, y: 0, z: g - 16.5 }} b={{ x: 20.16, y: 0, z: g - 16.5 }} />}
      {side === "arco" && <Seg cam={cam} a={{ x: -0.12, y: 0, z: g - 11 }} b={{ x: 0.12, y: 0, z: g - 11 }} w={4} />}
      {/* red: fondo y laterales (solo se ve desde el punto penal; desde el arco la cámara está detrás de ella) */}
      {side === "penal" && netLines.v.map((x) => (
        <Seg key={`v${x}`} cam={cam} a={{ x, y: 0, z: netZ }} b={{ x, y: GOAL_H * 0.9, z: netZ }} w={1} color={net} />
      ))}
      {side === "penal" && netLines.h.map((y) => (
        <Seg key={`h${y}`} cam={cam} a={{ x: -hw, y: Math.min(y, GOAL_H * 0.9), z: netZ }} b={{ x: hw, y: Math.min(y, GOAL_H * 0.9), z: netZ }} w={1} color={net} />
      ))}
      {side === "penal" && (
        <>
          <Seg cam={cam} a={{ x: -hw, y: GOAL_H, z: g }} b={{ x: -hw, y: GOAL_H * 0.9, z: netZ }} w={1.5} color={net} />
          <Seg cam={cam} a={{ x: hw, y: GOAL_H, z: g }} b={{ x: hw, y: GOAL_H * 0.9, z: netZ }} w={1.5} color={net} />
          <Seg cam={cam} a={{ x: -hw, y: 0, z: netZ }} b={{ x: -hw, y: 0, z: g }} w={1.5} color={net} />
          <Seg cam={cam} a={{ x: hw, y: 0, z: netZ }} b={{ x: hw, y: 0, z: g }} w={1.5} color={net} />
        </>
      )}
      {/* palos y travesaño (12 cm) */}
      <Post cam={cam} x={-hw} z={g} />
      <Post cam={cam} x={hw} z={g} />
      <Bar cam={cam} z={g} />
    </View>
  );
}

function Post({ cam, x, z }: { cam: Cam; x: number; z: number }) {
  const top = project(cam, x, GOAL_H, z);
  const bot = project(cam, x, 0, z);
  const w = Math.max(3, 0.12 * top.s);
  return <View style={[styles.post, { left: top.x - w / 2, top: top.y - w / 2, width: w, height: bot.y - top.y + w / 2 }]} />;
}
function Bar({ cam, z }: { cam: Cam; z: number }) {
  const l = project(cam, -GOAL_W / 2, GOAL_H, z);
  const r = project(cam, GOAL_W / 2, GOAL_H, z);
  const w = Math.max(3, 0.12 * l.s);
  return <View style={[styles.post, { left: l.x - w / 2, top: l.y - w / 2, width: r.x - l.x + w, height: w }]} />;
}

export default memo(Pitch);

const styles = StyleSheet.create({
  post: { position: "absolute", backgroundColor: "#f4f1ea", borderRadius: 3 },
});
