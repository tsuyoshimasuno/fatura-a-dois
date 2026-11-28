import { NOME_MES } from '@/lib/competencia';
import { listarCategoriasComUso } from '@/server/categorizacao/listar-categorias-com-uso';
import { CategoriasView } from './_components/categorias-view';

export default async function CategoriasPage() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const categorias = await listarCategoriasComUso(ano, mes);

  return (
    <main className="mm-body mm-body--estreito">
      <CategoriasView categorias={categorias} mesCurto={NOME_MES[mes].slice(0, 3).toLowerCase()} />
    </main>
  );
}
