import Input from "fatura-a-dois/Input";

export function Default() {
  return <Input placeholder="Nome do estabelecimento" style={{ width: 260 }} />;
}

export function Disabled() {
  return (
    <Input placeholder="Não editável" disabled style={{ width: 260 }} />
  );
}

export function Invalid() {
  return (
    <Input
      aria-invalid
      defaultValue="valor inválido"
      style={{ width: 260 }}
    />
  );
}
