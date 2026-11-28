import {
  listarCartoesAtribuidos,
  listarCartoesPendentes,
  listarCartoesRejeitados,
} from '@/server/ingestao/mapear-cartao';
import { CartoesView } from './_components/cartoes-view';

export default async function CartoesPage() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;

  const [pendentes, grupos, rejeitados] = await Promise.all([
    listarCartoesPendentes(),
    listarCartoesAtribuidos(ano, mes),
    listarCartoesRejeitados(),
  ]);

  return (
    <main className="mm-body">
      <CartoesView
        pendentes={pendentes.map((c) => ({
          id: c.id,
          final4: c.numeroMascarado.slice(-4),
          competencia: c.competencia,
          qtdLancamentos: c.qtdLancamentos,
          somaCentavos: c.somaCentavos,
          primeiroUso: c.primeiroUso,
        }))}
        grupos={grupos}
        rejeitados={rejeitados.map((c) => ({ id: c.id, final4: c.numeroMascarado.slice(-4) }))}
        mes={mes}
      />
    </main>
  );
}
