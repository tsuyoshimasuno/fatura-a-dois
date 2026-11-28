import { listarCartoesAtribuidos } from '@/server/ingestao/mapear-cartao';
import { listarComprasEmAndamento } from '@/server/parcelas/compras-em-andamento';
import { projetarParcelasFuturas } from '@/server/parcelas/projetar-parcelas-futuras';
import { obterPessoas } from '@/server/perfil/perfil';
import { projetarPorPessoa } from '@/lib/meio-a-meio/parcelas';
import { ParcelasView } from './_components/parcelas-view';

// Parcelas Meio a Meio (captures/parcelas-claro.png, parcelas-escuro.png).
export default async function ParcelasPage() {
  const agora = new Date();
  const [competencias, compras, pessoas, grupos] = await Promise.all([
    projetarParcelasFuturas(),
    listarComprasEmAndamento(),
    obterPessoas(),
    listarCartoesAtribuidos(agora.getFullYear(), agora.getMonth() + 1),
  ]);

  const donoPorCartao = new Map<number, string | null>();
  for (const { pessoa, cartoes } of grupos) for (const c of cartoes) donoPorCartao.set(c.id, pessoa.usuarioId);
  const [azul, rosa] = pessoas;
  // PAR-02 e PAR-03: as próximas 4 competências, divididas por pessoa.
  const porPessoa =
    azul && rosa ? projetarPorPessoa(competencias.slice(0, 4), donoPorCartao, [azul.usuarioId, rosa.usuarioId]) : [];

  return (
    <main className="mm-body">
      <ParcelasView competencias={porPessoa} compras={compras} pessoas={pessoas} />
    </main>
  );
}
