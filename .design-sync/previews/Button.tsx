import Button from "fatura-a-dois/Button";

export function Variants() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      <Button>Salvar</Button>
      <Button variant="destructive">Excluir</Button>
      <Button variant="outline">Cancelar</Button>
      <Button variant="secondary">Rever depois</Button>
      <Button variant="ghost">Ignorar</Button>
      <Button variant="link">Ver detalhes</Button>
    </div>
  );
}

export function Sizes() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Button size="xs">Extra pequeno</Button>
      <Button size="sm">Pequeno</Button>
      <Button size="default">Padrão</Button>
      <Button size="lg">Grande</Button>
    </div>
  );
}

export function Disabled() {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <Button disabled>Salvar</Button>
      <Button variant="destructive" disabled>
        Excluir
      </Button>
    </div>
  );
}
