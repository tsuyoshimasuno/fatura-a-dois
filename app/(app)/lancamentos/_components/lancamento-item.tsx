'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { formatarData } from '@/lib/data';
import { formatarValorEmReais } from '@/lib/moeda';
import { corrigirCategoriaLancamento } from '@/server/categorizacao/corrigir-categoria';
import { criarCategoriaComIconeSugerido } from '@/server/categorizacao/gerenciar-categorias';
import { classeCorCategoria } from '@/lib/categoria-cor';
import { ehIconeCategoriaValido, ICONE_CATEGORIA_COMPONENTE } from '@/lib/categoria-icones';
import { dividirLancamento, removerDivisao } from '@/server/visualizacao/dividir-lancamento';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { SelectNative } from '@/components/ui/select-native';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

type Categoria = { id: number; nome: string };

type Lancamento = {
  id: number;
  data: string;
  estabelecimento: string;
  valorCentavos: number;
  categoriaId: number | null;
  categoriaNome: string | null;
  // Ícone escolhido pelo casal para a categoria (spec-icone-categoria-
  // escolhido.md) -- `null` quando a categoria não tem ícone escolhido ou
  // quando `categoriaRemovida`/sem categoria (o servidor já aplica esse
  // tratamento em `corrigir-categoria.ts`, mesmo cuidado de `categoriaNome`).
  categoriaIcone: string | null;
  categoriaRemovida: boolean;
  parcelaNumero: number | null;
  parcelaTotal: number | null;
  titularNome: string | null;
  // Divisão (Epic 6, Story 6.2, generaliza o repasse binário da Story 6.1) --
  // `outroContaId`/`outroNome` são o alvo da ação de dividir (a outra das
  // duas contas relativa ao titular do cartão), `null` quando titular ainda
  // não mapeado ou contas do casal indisponíveis. `destinatarioNome` é
  // resolvido separadamente (via `divisaoParaId` direto, não via "outra
  // conta") para o badge continuar correto mesmo se a lista de contas do
  // casal degradar -- achado do review pass 1 (Edge Case Hunter, Story 6.1).
  // `divisaoValorCentavos` é o valor atualmente atribuído ao destinatário
  // (`null` quando `dividido` é `false`) -- repasse total (Story 6.1) é o
  // caso degenerado em que esse valor é igual a `valorCentavos`.
  dividido: boolean;
  divisaoValorCentavos: number | null;
  outroContaId: string | null;
  outroNome: string | null;
  destinatarioNome: string | null;
};

type LancamentoItemProps = {
  item: Lancamento;
  categorias: Categoria[];
};

// Mesmo raciocínio de `cartao-pendente-item.tsx`/`cartao-rejeitado-item.tsx`:
// dividir/editar/remover pode tirar o lançamento da lista filtrada por
// Pessoa (cliente-side) assim que `router.refresh()` roda -- sem este
// atraso, a mensagem de sucesso nunca chegaria a ser lida.
const ATRASO_REFRESH_MS = 2500;

// Valor padrão pré-preenchido no input de divisão: o total do lançamento
// quando ainda não dividido (confirmar sem editar = repasse total, mesma
// conveniência de um clique só da Story 6.1), ou o valor atualmente
// atribuído quando já dividido (editar o valor existente).
function valorPadraoDivisao(item: Pick<Lancamento, 'dividido' | 'divisaoValorCentavos' | 'valorCentavos'>): string {
  const centavos = item.dividido ? (item.divisaoValorCentavos as number) : item.valorCentavos;
  return (centavos / 100).toFixed(2);
}

export function LancamentoItem({ item, categorias }: LancamentoItemProps) {
  const router = useRouter();
  const emVooRef = useRef(false);
  const emVooCriacaoRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; message: string } | null>(null);
  // `null` = nenhuma ação de divisão em voo; distingue "dividindo/editando"
  // de "removendo" para a label de progresso certa em cada botão.
  const [acaoDivisaoEmVoo, setAcaoDivisaoEmVoo] = useState<'dividir' | 'remover' | null>(null);
  const [divisaoResultado, setDivisaoResultado] = useState<{ ok: boolean; message: string } | null>(null);
  const [valorDivisaoInput, setValorDivisaoInput] = useState(() => valorPadraoDivisao(item));
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      // Se um refresh estava agendado (dividir/editar/remover com sucesso) e
      // o item saiu da lista filtrada antes do atraso terminar (ex.: troca
      // do filtro de Pessoa logo após a ação), o refresh precisa acontecer
      // mesmo assim -- senão o resumo/total da tela fica desatualizado até
      // uma navegação não relacionada disparar o próximo refresh. Achado do
      // review pass 2 (Blind Hunter, Story 6.1).
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
        router.refresh();
      }
    };
  }, [router]);

  // Form de correção/divisão some por padrão -- deixa a lista "clean" pra
  // revisar 100+ itens de uma vez. O ícone revela o form inline (sem modal,
  // sem perder o lugar na lista); fecha sozinho após uma ação bem-sucedida.
  const [editando, setEditando] = useState(false);
  const painelId = `corrigir-categoria-${item.id}`;

  const [editandoDivisao, setEditandoDivisao] = useState(false);
  const divisaoPainelId = `dividir-lancamento-${item.id}`;

  function handleToggleDivisao() {
    if (!editandoDivisao) {
      // Reabrir: repopula o valor com o estado atual (total se ainda não
      // dividido, valor atribuído se já dividido) -- garante que reabrir o
      // painel depois de um refresh (ex.: a outra pessoa já editou) mostra o
      // valor certo, não um valor obsoleto de uma abertura anterior.
      setValorDivisaoInput(valorPadraoDivisao(item));
      setDivisaoResultado(null);
    }
    setEditandoDivisao((valor) => !valor);
  }

  async function handleSubmitDivisao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (acaoDivisaoEmVoo !== null) return;
    if (!item.outroContaId) return;

    const valorReais = Number(valorDivisaoInput);

    // Validação inline (Boundaries da spec): valor nunca zero/negativo nem
    // excede o total -- checado aqui ANTES de qualquer chamada ao servidor
    // (que valida de novo, fronteira real). `Number(...)` de uma string
    // vazia/malformada vira `NaN`/não finito, tratado como inválido em vez
    // de deixar `Math.round(NaN * 100)` virar `NaN` e seguir adiante.
    if (!Number.isFinite(valorReais)) {
      setDivisaoResultado({ ok: false, message: 'Informe um valor válido.' });
      return;
    }

    const valorCentavos = Math.round(valorReais * 100);

    if (valorCentavos <= 0) {
      setDivisaoResultado({ ok: false, message: 'O valor dividido precisa ser maior que zero.' });
      return;
    }

    if (valorCentavos > item.valorCentavos) {
      setDivisaoResultado({ ok: false, message: 'O valor dividido não pode exceder o total do lançamento.' });
      return;
    }

    setAcaoDivisaoEmVoo('dividir');
    setDivisaoResultado(null);

    let resposta: { ok: boolean; message?: string };
    try {
      // `item.divisaoValorCentavos` é o estado que ESTE cliente tinha em mãos
      // (via props, resultado do último `router.refresh()`) -- guard de
      // concorrência real no servidor, não um valor relido na hora (achado
      // do teste ponta a ponta: ver comentário em `dividir-lancamento.ts`).
      resposta = await dividirLancamento(item.id, item.outroContaId, valorCentavos, item.divisaoValorCentavos);
    } catch {
      setDivisaoResultado({ ok: false, message: 'Falha inesperada ao dividir lançamento. Tente novamente.' });
      setAcaoDivisaoEmVoo(null);
      return;
    }

    if (resposta.ok) {
      // Lançamento parcelado (mesma condição do indicador "N/M" já exibido):
      // a ação também propaga para as parcelas seguintes já existentes da
      // mesma compra (server/visualizacao/dividir-lancamento.ts) -- a
      // mensagem precisa deixar isso visível, não só o efeito neste item
      // (achado do review pass 2/Blind Hunter da Story 6.1: "silent" propagation).
      const ehParcelado = item.parcelaNumero !== null && item.parcelaTotal !== null && item.parcelaTotal > 1;
      const sufixoParcelas = ehParcelado ? ' (e as parcelas seguintes desta compra)' : '';
      setDivisaoResultado({
        ok: true,
        message: `Dividido com ${item.outroNome}${sufixoParcelas}.`,
      });
      // Mantém os botões desabilitados até o refresh agendado rodar -- um
      // reclique dentro da janela de atraso reenviaria a mesma ação (o guard
      // do servidor rejeitaria com "estado já mudou", mensagem que
      // sobrescreveria a de sucesso que acabou de aparecer, achado do review
      // pass 1/Edge Case Hunter da Story 6.1).
      refreshTimeoutRef.current = setTimeout(() => {
        router.refresh();
        setAcaoDivisaoEmVoo(null);
        setEditandoDivisao(false);
      }, ATRASO_REFRESH_MS);
    } else {
      setDivisaoResultado({ ok: false, message: resposta.message ?? 'Falha ao dividir lançamento.' });
      setAcaoDivisaoEmVoo(null);
    }
  }

  async function handleRemoverDivisao() {
    if (acaoDivisaoEmVoo !== null || item.divisaoValorCentavos === null) return;

    setAcaoDivisaoEmVoo('remover');
    setDivisaoResultado(null);

    let resposta: { ok: boolean; message?: string };
    try {
      resposta = await removerDivisao(item.id, item.divisaoValorCentavos);
    } catch {
      setDivisaoResultado({ ok: false, message: 'Falha inesperada ao remover divisão. Tente novamente.' });
      setAcaoDivisaoEmVoo(null);
      return;
    }

    if (resposta.ok) {
      const ehParcelado = item.parcelaNumero !== null && item.parcelaTotal !== null && item.parcelaTotal > 1;
      const sufixoParcelas = ehParcelado ? ' (e as parcelas seguintes desta compra)' : '';
      setDivisaoResultado({ ok: true, message: `Divisão removida${sufixoParcelas}.` });
      refreshTimeoutRef.current = setTimeout(() => {
        router.refresh();
        setAcaoDivisaoEmVoo(null);
        setEditandoDivisao(false);
      }, ATRASO_REFRESH_MS);
    } else {
      setDivisaoResultado({ ok: false, message: resposta.message ?? 'Falha ao remover divisão.' });
      setAcaoDivisaoEmVoo(null);
    }
  }

  const divisaoIconeLabel = item.dividido ? `Editar divisão com ${item.outroNome}` : `Dividir com ${item.outroNome}`;
  const divisaoConfirmarLabel =
    acaoDivisaoEmVoo === 'dividir' ? (item.dividido ? 'Atualizando divisão...' : 'Dividindo...') : 'Confirmar';
  const divisaoRemoverLabel = acaoDivisaoEmVoo === 'remover' ? 'Removendo divisão...' : 'Remover divisão';

  // Badge (Story 6.2, generaliza o badge da Story 6.1): sempre mostra o
  // valor atribuído no texto -- "(de R$X)" some quando o valor atribuído já
  // é igual ao total (repasse total, caso degenerado da divisão, nunca um
  // badge diferente). Fallback genérico se `destinatarioNome` não resolver
  // (contas do casal degradadas) -- nunca esconder o badge enquanto o painel
  // continuar oferecendo "Editar divisão"/"Remover divisão": os dois têm que
  // concordar sobre o estado do lançamento (mesmo achado do review pass 2 da
  // Story 6.1).
  const badgeDivisaoTexto = !item.dividido
    ? null
    : item.divisaoValorCentavos === item.valorCentavos
      ? `Repassado${item.destinatarioNome !== null ? ` a ${item.destinatarioNome}` : ''}`
      : `${formatarValorEmReais(item.divisaoValorCentavos as number)} repassado${
          item.destinatarioNome !== null ? ` a ${item.destinatarioNome}` : ''
        } (de ${formatarValorEmReais(item.valorCentavos)})`;

  const categoriaAtualLabel = item.categoriaRemovida
    ? 'Categoria removida'
    : (item.categoriaNome ?? 'Sem categoria');

  // category-icon (spec-snowui-lancamentos-highlight-e-icone-categoria.md):
  // fallback neutro (sem inicial, `.category-icon--neutral`) para categoria
  // removida ou ausente -- nunca renderiza "null"/"undefined". `.trim()`
  // cobre o caso degenerado de um nome só com espaços (mesmo raciocínio de
  // `primeiroNome` em lib/pessoa.ts: nunca deixar a UI vazia/quebrada por um
  // dado inesperado); `validarNome` em gerenciar-categorias.ts já garante
  // que todo nome persistido é trim()ado e não-vazio, então isto é defesa em
  // profundidade, não um caminho alcançável na prática. A cor usa o nome
  // completo (não só a inicial), então "Mercado" e "Moradia" podem cair em
  // cores diferentes. `Array.from(...)[0]` (não `.charAt(0)`) evita cortar
  // um par substituto ao meio quando o nome começa com um caractere fora do
  // BMP (ex.: emoji) -- achado de review real, categorias são texto livre.
  const categoriaNomeValido =
    !item.categoriaRemovida && item.categoriaNome !== null ? item.categoriaNome.trim() : '';
  // Ícone escolhido (spec-icone-categoria-escolhido.md): mesmo guard de
  // `categoriaNomeValido` (nunca para categoria removida/ausente) mais
  // validação contra o enum fechado -- defesa em profundidade contra um
  // valor desatualizado/adulterado no banco, mesmo raciocínio de
  // `categoriaNomeValido` acima (na prática `corrigir-categoria.ts` já
  // garante os dois cuidados no servidor).
  const categoriaIconeValido =
    categoriaNomeValido.length > 0 && item.categoriaIcone !== null && ehIconeCategoriaValido(item.categoriaIcone)
      ? item.categoriaIcone
      : null;
  const categoriaCirculo =
    categoriaNomeValido.length > 0
      ? {
          inicial: Array.from(categoriaNomeValido)[0].toUpperCase(),
          classeCor: classeCorCategoria(categoriaNomeValido),
          IconeEscolhido: categoriaIconeValido ? ICONE_CATEGORIA_COMPONENTE[categoriaIconeValido] : null,
        }
      : null;

  const categoriaAtualSelecionavel =
    !item.categoriaRemovida && item.categoriaId !== null ? String(item.categoriaId) : '';

  // Select controlado (em vez de defaultValue) só pra permitir pré-selecionar
  // a categoria recém-criada inline sem precisar de uma ref imperativa --
  // fora isso, se comporta exatamente como o defaultValue de antes.
  const [categoriaId, setCategoriaId] = useState(categoriaAtualSelecionavel);

  // Categoria criada inline (via "+ Nova categoria") pode ainda não estar em
  // `categorias` -- essa prop só chega depois que o `router.refresh()` busca
  // de novo no servidor. Mesclada localmente pra a categoria já aparecer
  // como opção selecionável na hora, sem esperar o round-trip. Uma vez que
  // `categorias` alcança e já contém o id, o `.some` abaixo evita duplicar.
  const [categoriaExtra, setCategoriaExtra] = useState<Categoria | null>(null);
  const categoriasDisponiveis = useMemo(
    () => (categoriaExtra && !categorias.some((cat) => cat.id === categoriaExtra.id) ? [...categorias, categoriaExtra] : categorias),
    [categorias, categoriaExtra]
  );

  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const [loadingCriacao, setLoadingCriacao] = useState(false);
  const [resultadoCriacao, setResultadoCriacao] = useState<{ ok: boolean; message: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emVooRef.current) return;

    const formData = new FormData(event.currentTarget);
    const bruto = formData.get('categoria_id');

    if (!bruto) {
      setResultado({ ok: false, message: 'Selecione uma categoria.' });
      return;
    }

    const categoriaIdEscolhida = Number(bruto);

    if (!Number.isInteger(categoriaIdEscolhida)) {
      setResultado({ ok: false, message: 'Categoria inválida.' });
      return;
    }

    emVooRef.current = true;
    setLoading(true);
    setResultado(null);

    try {
      const resposta = await corrigirCategoriaLancamento(item.id, categoriaIdEscolhida);
      if (resposta.ok) {
        setEditando(false);
        router.refresh();
      } else {
        setResultado({ ok: false, message: resposta.message ?? 'Falha ao corrigir categoria.' });
      }
    } catch {
      setResultado({ ok: false, message: 'Falha inesperada ao corrigir categoria. Tente novamente.' });
    } finally {
      emVooRef.current = false;
      setLoading(false);
    }
  }

  async function handleCriarCategoria(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emVooCriacaoRef.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const nome = String(formData.get('nome') ?? '');

    emVooCriacaoRef.current = true;
    setLoadingCriacao(true);
    setResultadoCriacao(null);

    try {
      const resposta = await criarCategoriaComIconeSugerido(nome);
      if (resposta.ok && resposta.categoria) {
        setCategoriaExtra({ id: resposta.categoria.id, nome: resposta.categoria.nome });
        setCategoriaId(String(resposta.categoria.id));
        setCriandoCategoria(false);
        form.reset();
        router.refresh();
      } else {
        setResultadoCriacao({ ok: false, message: resposta.message ?? 'Falha ao criar categoria.' });
      }
    } catch {
      setResultadoCriacao({ ok: false, message: 'Falha inesperada ao criar categoria. Tente novamente.' });
    } finally {
      emVooCriacaoRef.current = false;
      setLoadingCriacao(false);
    }
  }

  return (
    <li>
      <Card>
        <CardContent>
          <div style={{ marginBottom: '0.5rem' }}>
            {categoriaCirculo ? (
              <span
                className={`category-icon ${categoriaCirculo.classeCor}`}
                role="img"
                aria-label={`Categoria: ${categoriaNomeValido}`}
                title={categoriaNomeValido}
              >
                {categoriaCirculo.IconeEscolhido ? (
                  <categoriaCirculo.IconeEscolhido className="category-icon-svg" />
                ) : (
                  categoriaCirculo.inicial
                )}
              </span>
            ) : (
              <span className="category-icon category-icon--neutral" aria-hidden="true" />
            )}
            <strong>{formatarData(item.data)}</strong> -- {item.estabelecimento} --{' '}
            {formatarValorEmReais(item.valorCentavos)}
            {item.titularNome !== null && (
              <>
                {' '}
                <span className="titular-badge">{item.titularNome}</span>
              </>
            )}
            {badgeDivisaoTexto !== null && (
              <>
                {' '}
                <span className="badge-repasse">{badgeDivisaoTexto}</span>
              </>
            )}
            {/* Indicador de parcela só aparece quando os dois campos vêm preenchidos
                juntos (sempre gravados na mesma escrita, Story 5.1) -- avulso
                (parcelaTotal null ou 1) nunca ganha esse sufixo. */}
            {item.parcelaNumero !== null && item.parcelaTotal !== null && item.parcelaTotal > 1 && (
              <> -- {item.parcelaNumero}/{item.parcelaTotal}</>
            )}
          </div>
          <div className="field-inline" style={{ marginBottom: editando || editandoDivisao ? '0.75rem' : 0 }}>
            <span className="hint">Categoria atual: {categoriaAtualLabel}</span>
            <button
              type="button"
              className="icon-button"
              aria-expanded={editando}
              aria-controls={painelId}
              aria-label={editando ? 'Fechar correção de categoria' : 'Corrigir categoria'}
              title={editando ? 'Fechar correção de categoria' : 'Corrigir categoria'}
              onClick={() => setEditando((valor) => !valor)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {item.outroContaId !== null && (
              <button
                type="button"
                className="icon-button"
                aria-expanded={editandoDivisao}
                aria-controls={divisaoPainelId}
                aria-label={editandoDivisao ? 'Fechar divisão' : divisaoIconeLabel}
                title={editandoDivisao ? 'Fechar divisão' : divisaoIconeLabel}
                onClick={handleToggleDivisao}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M7 7h11l-3-3m3 3-3 3M17 17H6l3 3m-3-3 3-3"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
          </div>
          {divisaoResultado &&
            (divisaoResultado.ok ? (
              <p className="hint" aria-live="polite" style={{ marginBottom: '0.5rem' }}>
                {divisaoResultado.message}
              </p>
            ) : (
              <Alert variant="destructive" style={{ marginBottom: '0.5rem' }}>
                <AlertDescription>{divisaoResultado.message}</AlertDescription>
              </Alert>
            ))}
          {editandoDivisao && item.outroContaId !== null && (
            <div id={divisaoPainelId} style={{ marginBottom: '0.75rem' }}>
              <form onSubmit={handleSubmitDivisao} className="field-inline">
                <Label htmlFor={`dividir-valor-${item.id}`} className="sr-only">
                  Valor a dividir com {item.outroNome} para {item.estabelecimento}
                </Label>
                <Input
                  id={`dividir-valor-${item.id}`}
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={(item.valorCentavos / 100).toFixed(2)}
                  value={valorDivisaoInput}
                  onChange={(event) => setValorDivisaoInput(event.target.value)}
                  required
                  disabled={acaoDivisaoEmVoo !== null}
                />
                <Button type="submit" disabled={acaoDivisaoEmVoo !== null}>
                  {divisaoConfirmarLabel}
                </Button>
                {item.dividido && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={acaoDivisaoEmVoo !== null}
                    onClick={handleRemoverDivisao}
                  >
                    {divisaoRemoverLabel}
                  </Button>
                )}
              </form>
            </div>
          )}
          {editando && (
            <div id={painelId}>
              {categoriasDisponiveis.length === 0 ? (
                <p className="hint" style={{ marginBottom: '0.5rem' }}>Nenhuma categoria cadastrada ainda.</p>
              ) : (
                <form onSubmit={handleSubmit} className="field-inline">
                  <Label htmlFor={`corrigir-categoria-select-${item.id}`} className="sr-only">
                    Selecionar categoria para {item.estabelecimento}
                  </Label>
                  <SelectNative
                    id={`corrigir-categoria-select-${item.id}`}
                    name="categoria_id"
                    value={categoriaId}
                    onChange={(event) => setCategoriaId(event.target.value)}
                    required
                    disabled={loading}
                  >
                    <option value="" disabled>
                      Selecione a categoria
                    </option>
                    {categoriasDisponiveis.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nome}
                      </option>
                    ))}
                  </SelectNative>
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Corrigindo...' : 'Corrigir'}
                  </Button>
                </form>
              )}

              {/* Criar categoria sem sair da tela -- antes disso o único caminho
                  era navegar até /categorias e voltar, perdendo o lugar na lista
                  de 100+ itens (feedback do usuário). */}
              {!criandoCategoria ? (
                <Button
                  type="button"
                  variant="secondary"
                  style={{ marginTop: '0.5rem' }}
                  onClick={() => setCriandoCategoria(true)}
                >
                  + Nova categoria
                </Button>
              ) : (
                <form onSubmit={handleCriarCategoria} className="field-inline" style={{ marginTop: '0.5rem' }}>
                  <Label htmlFor={`nova-categoria-nome-${item.id}`} className="sr-only">
                    Nome da nova categoria para {item.estabelecimento}
                  </Label>
                  <Input
                    id={`nova-categoria-nome-${item.id}`}
                    type="text"
                    name="nome"
                    placeholder="Nome da categoria"
                    required
                    disabled={loadingCriacao}
                  />
                  <Button type="submit" disabled={loadingCriacao}>
                    {loadingCriacao ? 'Criando...' : 'Criar'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={loadingCriacao}
                    onClick={() => setCriandoCategoria(false)}
                  >
                    Cancelar
                  </Button>
                </form>
              )}

              {resultadoCriacao && !resultadoCriacao.ok && (
                <Alert variant="destructive" style={{ marginTop: '0.5rem' }}>
                  <AlertDescription>{resultadoCriacao.message}</AlertDescription>
                </Alert>
              )}
            </div>
          )}
          {resultado && !resultado.ok && (
            <Alert variant="destructive" style={{ marginTop: '0.5rem' }}>
              <AlertDescription>{resultado.message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </li>
  );
}
