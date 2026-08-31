import Separator from "fatura-a-dois/Separator";

export function Horizontal() {
  return (
    <div style={{ width: 260 }}>
      <p style={{ margin: 0 }}>Lançamentos</p>
      <Separator style={{ margin: "8px 0" }} />
      <p style={{ margin: 0 }}>Pendentes</p>
    </div>
  );
}

export function Vertical() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, height: 32 }}>
      <span>Tsuyoshi</span>
      <Separator orientation="vertical" />
      <span>Milena</span>
    </div>
  );
}
