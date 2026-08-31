import Label from "fatura-a-dois/Label";
import Input from "fatura-a-dois/Input";

export function Default() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 260 }}>
      <Label htmlFor="estabelecimento-demo">Estabelecimento</Label>
      <Input id="estabelecimento-demo" placeholder="Nome do estabelecimento" />
    </div>
  );
}
