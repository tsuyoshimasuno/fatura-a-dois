import SelectNative from "fatura-a-dois/SelectNative";

export function Default() {
  return (
    <SelectNative style={{ width: 220 }} defaultValue="lancamentos">
      <option value="inicio">Início</option>
      <option value="lancamentos">Lançamentos</option>
      <option value="cartoes">Cartões</option>
      <option value="categorias">Categorias</option>
    </SelectNative>
  );
}

export function Disabled() {
  return (
    <SelectNative style={{ width: 220 }} disabled defaultValue="">
      <option value="" disabled>
        Selecione uma categoria
      </option>
    </SelectNative>
  );
}
