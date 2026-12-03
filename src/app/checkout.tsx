import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PickerSheet from "@/components/PickerSheet";
import { Button, Chip, Display, PressableScale, T } from "@/components/ui";
import { checkCoupon, checkout, type Payment } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { shippingFor, useCart } from "@/lib/cart";
import { DEPARTMENTS, PSE_BANKS } from "@/lib/colombia";
import { formatCOP } from "@/lib/format";
import { C, F, R, S } from "@/theme";

type Method = Payment["method"];
const METHODS: { id: Method; label: string; hint: string }[] = [
  { id: "cod", label: "Contraentrega", hint: "Pagas en efectivo cuando te llegue." },
  { id: "nequi", label: "Nequi", hint: "Te llega la solicitud de pago a tu Nequi." },
  { id: "pse", label: "PSE", hint: "Débito desde tu banco." },
  { id: "card", label: "Tarjeta", hint: "Crédito o débito, hasta 36 cuotas." },
];

// sin sesión no se puede pagar: el pedido debe quedar en una cuenta
export default function Checkout() {
  const { me, ready } = useAuth();
  useEffect(() => {
    if (ready && !me) router.replace({ pathname: "/ingresar", params: { volver: "checkout" } });
  }, [ready, me]);
  if (!me) return <View style={{ flex: 1, backgroundColor: C.night }} />;
  return <CheckoutForm />;
}

function CheckoutForm() {
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const { me, refresh } = useAuth();
  const [f, setF] = useState({ email: me?.email ?? "", name: me?.name ?? "", phone: "", document: "", address: "", city: me?.city ?? "", department: "", notes: "" });
  const [method, setMethod] = useState<Method>("cod");
  const [pay, setPay] = useState({ nequi: "", bank: "", personType: "natural" as "natural" | "juridica", number: "", holder: "", exp: "", cvc: "", installments: 1 });
  const [coupon, setCoupon] = useState<{ code: string; discount: number; label: string } | null>(null);
  const [code, setCode] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [picker, setPicker] = useState<"department" | "city" | "bank" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const shipping = shippingFor(cart.subtotal);
  const total = Math.max(0, cart.subtotal - (coupon?.discount ?? 0)) + shipping;
  const upd = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function applyCoupon(c = code) {
    setCouponErr("");
    try {
      const r = await checkCoupon(c.trim().toUpperCase(), cart.subtotal);
      setCoupon(r);
      setCode(r.code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setCoupon(null);
      setCouponErr((e as Error).message);
    }
  }

  function payment(): Payment {
    if (method === "nequi") return { method, phone: pay.nequi };
    if (method === "pse") return { method, bank: pay.bank, personType: pay.personType };
    if (method === "card") return { method, number: pay.number, holder: pay.holder, exp: pay.exp, cvc: pay.cvc, installments: pay.installments };
    return { method: "cod" };
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const r = await checkout({ items: cart.toCheckout(), customer: { ...f, notes: f.notes || undefined }, payment: payment(), coupon: coupon?.code });
      cart.clear();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refresh();
      router.replace({ pathname: "/pedido/[number]", params: { number: r.number, total: String(total), stickers: String(r.stickers.length) } });
    } catch (e) {
      setError((e as Error).message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  }

  const myCoupons = me?.coupons ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.night }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 180, gap: S.lg }} keyboardShouldPersistTaps="handled">
        <Section title="Contacto">
          <Field label="Correo" value={f.email} onChangeText={upd("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <Field label="Nombre completo" value={f.name} onChangeText={upd("name")} autoComplete="name" />
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <Field label="Celular" value={f.phone} onChangeText={(v) => upd("phone")(v.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" placeholder="3001234567" style={{ flex: 1 }} />
            <Field label="Cédula" value={f.document} onChangeText={(v) => upd("document")(v.replace(/\D/g, "").slice(0, 11))} keyboardType="number-pad" style={{ flex: 1 }} />
          </View>
        </Section>

        <Section title="Envío">
          <Select label="Departamento" value={f.department} onPress={() => setPicker("department")} />
          <Select label="Ciudad" value={f.city} onPress={() => (f.department ? setPicker("city") : setPicker("department"))} />
          <Field label="Dirección" value={f.address} onChangeText={upd("address")} placeholder="Calle 10 # 43-20, apto 301" autoComplete="street-address" />
          <Field label="Notas para la entrega (opcional)" value={f.notes} onChangeText={upd("notes")} />
        </Section>

        <Section title="Pago">
          <View style={st.wrap}>
            {METHODS.map((m) => (
              <Chip key={m.id} label={m.label} on={method === m.id} onPress={() => { setMethod(m.id); Haptics.selectionAsync(); }} />
            ))}
          </View>
          <Animated.View key={method} entering={FadeIn.duration(180)} style={{ gap: S.sm, marginTop: S.sm }}>
            <T style={{ color: C.chalk2, fontSize: 13 }}>{METHODS.find((m) => m.id === method)?.hint}</T>
            {method === "nequi" && <Field label="Celular Nequi" value={pay.nequi} onChangeText={(v) => setPay((p) => ({ ...p, nequi: v.replace(/\D/g, "").slice(0, 10) }))} keyboardType="phone-pad" />}
            {method === "pse" && (
              <>
                <Select label="Banco" value={pay.bank} onPress={() => setPicker("bank")} />
                <View style={st.wrap}>
                  <Chip label="Persona natural" on={pay.personType === "natural"} onPress={() => setPay((p) => ({ ...p, personType: "natural" }))} />
                  <Chip label="Persona jurídica" on={pay.personType === "juridica"} onPress={() => setPay((p) => ({ ...p, personType: "juridica" }))} />
                </View>
              </>
            )}
            {method === "card" && (
              <>
                <Field label="Número de tarjeta" value={pay.number} onChangeText={(v) => setPay((p) => ({ ...p, number: v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ") }))} keyboardType="number-pad" />
                <Field label="Nombre en la tarjeta" value={pay.holder} onChangeText={(v) => setPay((p) => ({ ...p, holder: v.toUpperCase() }))} autoCapitalize="characters" />
                <View style={{ flexDirection: "row", gap: S.sm }}>
                  <Field label="Vence (MM/AA)" value={pay.exp} onChangeText={(v) => { const d = v.replace(/\D/g, "").slice(0, 4); setPay((p) => ({ ...p, exp: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })); }} keyboardType="number-pad" style={{ flex: 1 }} />
                  <Field label="CVC" value={pay.cvc} onChangeText={(v) => setPay((p) => ({ ...p, cvc: v.replace(/\D/g, "").slice(0, 4) }))} keyboardType="number-pad" secureTextEntry style={{ flex: 1 }} />
                </View>
                <View style={st.wrap}>
                  {[1, 3, 6, 12].map((n) => (
                    <Chip key={n} label={n === 1 ? "1 cuota" : `${n} cuotas`} on={pay.installments === n} onPress={() => setPay((p) => ({ ...p, installments: n }))} />
                  ))}
                </View>
              </>
            )}
          </Animated.View>
        </Section>

        <Section title="Cupón">
          {myCoupons.length > 0 && (
            <View style={[st.wrap, { marginBottom: S.sm }]}>
              {myCoupons.map((c) => (
                <Chip key={c.code} label={`${c.code} · ${c.percent ? `${c.percent}%` : formatCOP(c.amount ?? 0)}`} on={coupon?.code === c.code} onPress={() => applyCoupon(c.code)} />
              ))}
            </View>
          )}
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <TextInput value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="CÓDIGO" placeholderTextColor={C.mute} autoCapitalize="characters" style={[st.input, { flex: 1 }]} accessibilityLabel="Código de cupón" />
            <Button label="Aplicar" kind="ghost" onPress={() => applyCoupon()} disabled={!code.trim()} />
          </View>
          {coupon ? <T style={{ color: C.lime, marginTop: 6 }}>{coupon.label}: −{formatCOP(coupon.discount)}</T> : null}
          {couponErr ? <T style={{ color: C.danger, marginTop: 6 }}>{couponErr}</T> : null}
        </Section>

        {error ? (
          <Animated.View entering={FadeInDown.duration(200)} style={st.err}>
            <T style={{ color: C.chalk }}>{error}</T>
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={[st.bar, { paddingBottom: insets.bottom + S.md }]}>
        <View style={st.row}>
          <T style={{ color: C.chalk2 }}>
            {cart.count} productos{shipping ? ` + envío ${formatCOP(shipping)}` : " · envío gratis"}
          </T>
          <T style={{ fontFamily: F.bold, fontSize: 20 }}>{formatCOP(total)}</T>
        </View>
        <Button label={`Pagar ${formatCOP(total)}`} loading={busy} disabled={cart.count === 0} onPress={submit} style={{ marginTop: S.sm }} />
      </View>

      <PickerSheet open={picker === "department"} title="Departamento" options={Object.keys(DEPARTMENTS)} value={f.department} onPick={(d) => setF((p) => ({ ...p, department: d, city: DEPARTMENTS[d]?.includes(p.city) ? p.city : "" }))} onClose={() => setPicker(null)} />
      <PickerSheet open={picker === "city"} title="Ciudad" options={DEPARTMENTS[f.department] ?? []} value={f.city} onPick={upd("city")} onClose={() => setPicker(null)} />
      <PickerSheet open={picker === "bank"} title="Banco" options={[...PSE_BANKS]} value={pay.bank} onPick={(b) => setPay((p) => ({ ...p, bank: b }))} onClose={() => setPicker(null)} />
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: S.sm }}>
      <Display size={24}>{title}</Display>
      {children}
    </View>
  );
}

function Field({ label, style, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={style}>
      <T style={st.label}>{label}</T>
      <TextInput placeholderTextColor={C.mute} style={st.input} accessibilityLabel={label} {...p} />
    </View>
  );
}

function Select({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <View>
      <T style={st.label}>{label}</T>
      <PressableScale onPress={onPress} style={[st.input, { justifyContent: "center" }]} accessibilityRole="button" accessibilityLabel={`${label}: ${value || "sin elegir"}`}>
        <T style={{ color: value ? C.chalk : C.mute }}>{value || "Elegir…"}</T>
      </PressableScale>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  label: { color: C.chalk2, fontSize: 12, marginBottom: 4, fontFamily: F.semibold },
  input: { minHeight: 50, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.night2, paddingHorizontal: S.md, color: C.chalk, fontFamily: F.body, fontSize: 16 },
  err: { padding: S.md, borderRadius: R.md, backgroundColor: "rgba(122,31,43,0.5)", borderWidth: 1, borderColor: C.burgundy },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, padding: S.md, backgroundColor: C.night, borderTopWidth: 1, borderTopColor: C.line },
});
