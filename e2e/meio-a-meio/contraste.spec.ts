import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/auth';
import { contrastRatio } from '../lib/wcag-contrast';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { semear } from '../seed/seed';
import { comBancoTeste, idDaConta } from '../seed/sql-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// TEMA-06: todo par texto/fundo de cada tela, nos dois temas, com pelo menos
// 4,5:1 (texto normal) ou 3:1 (texto grande: 24px, ou 18,66px em negrito), e
// as marcas de pessoa (marcadores, barras, pontos, gráfico) com pelo menos
// 3:1 contra o fundo em volta. As cores vêm da tela de verdade
// (getComputedStyle), com as camadas translúcidas compostas sobre o fundo
// opaco mais próximo. Controles desabilitados ficam de fora, como no WCAG.

// Cada tela no estado do seed, mais os estados que só aparecem com uma ação:
// o Início com a barra dividida (nenhum cartão pendente) e o editor de divisão aberto.
type Caso = { nome: string; path: string; prep?: () => Promise<void>; acao?: (page: Page) => Promise<void> };
const TELAS: Caso[] = [
  { nome: '/', path: '/' },
  {
    nome: '/ com a barra dividida',
    path: '/',
    prep: () =>
      comBancoTeste(async (sql) => {
        const tsuyoshi = await idDaConta(sql, CONTA_TSUYOSHI);
        await sql`update cartao set usuario_id = ${tsuyoshi} where usuario_id is null and terceiro = false`;
      }),
  },
  { nome: '/lancamentos', path: '/lancamentos' },
  {
    nome: '/lancamentos com o editor de divisão aberto',
    path: '/lancamentos',
    acao: (page) => page.getByRole('button', { name: 'Dividir Restaurante Sabor' }).click(),
  },
  { nome: '/cartoes', path: '/cartoes' },
  { nome: '/categorias', path: '/categorias' },
  { nome: '/parcelas', path: '/parcelas' },
  { nome: '/upload', path: '/upload' },
];
const TEMAS = ['claro', 'escuro'] as const;
const CARD_CLARO = 'rgb(255, 255, 255)';
const HACHURA_CLARO = 'rgb(236, 238, 241)'; // --hatch #eceef1

type Par = { onde: string; texto: string; fg: string; bg: string; minimo: number };

// Coleta no navegador os pares de cada texto visível e de cada marca de pessoa.
async function coletarPares(page: Page): Promise<Par[]> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

    function rgba(cor: string): [number, number, number, number] {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = cor;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    }

    function compor(camadas: string[]): string {
      ctx.clearRect(0, 0, 1, 1);
      for (const c of camadas) {
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    }

    // Fundos efetivos: camadas de fundo de `el` para cima até a primeira
    // opaca, pintadas de baixo para cima. Um fundo em gradiente (a hachura das
    // linhas sem dono) pinta por cima da cor do próprio elemento: cada cor do
    // gradiente vira um fundo possível, e o texto precisa passar sobre todos.
    function fundos(el: Element): string[] {
      const acima: string[] = [];
      const abaixo: string[] = [];
      let listras: string[] = [];
      for (let no: Element | null = el; no; no = no.parentElement) {
        const estilo = getComputedStyle(no);
        const destino = listras.length ? abaixo : acima;
        if (!listras.length && estilo.backgroundImage.includes('gradient')) {
          listras = estilo.backgroundImage.match(/rgba?\([^)]*\)/g) ?? [];
          if (listras.length && listras.every((c) => rgba(c)[3] >= 1)) break;
        }
        const cor = estilo.backgroundColor;
        const [, , , a] = rgba(cor);
        if (a > 0) {
          (listras.length ? abaixo : destino).push(cor);
          if (a >= 1) break;
        }
      }
      const base = [getComputedStyle(document.body).backgroundColor, ...abaixo.reverse()];
      const topo = acima.reverse();
      if (!listras.length) return [compor([...base, ...topo])];
      return [...new Set(listras.map((l) => compor([...base, l, ...topo])))];
    }

    function fundo(el: Element): string {
      return fundos(el)[0];
    }

    // Cor do texto composta sobre o fundo (texto translúcido).
    function frente(cor: string, bg: string): string {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1, 1);
      ctx.fillStyle = cor;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    }

    function desabilitado(el: Element): boolean {
      return Boolean(el.closest(':disabled, [aria-disabled="true"]'));
    }

    function descrever(el: Element): string {
      const classe = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
      return `${el.tagName.toLowerCase()}${classe ? `.${classe}` : ''}`;
    }

    const pares: { onde: string; texto: string; fg: string; bg: string; minimo: number }[] = [];

    for (const el of Array.from(document.querySelectorAll('body *'))) {
      if (el.closest('nextjs-portal, script, style, noscript, template')) continue;
      const temTexto = Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      if (!temTexto || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || desabilitado(el)) continue;
      const estilo = getComputedStyle(el);
      if (estilo.clip === 'rect(0px, 0px, 0px, 0px)' || (el.clientWidth <= 1 && el.clientHeight <= 1 && !(el instanceof SVGElement))) continue;
      const tamanho = parseFloat(estilo.fontSize);
      const peso = Number(estilo.fontWeight) || 400;
      const grande = tamanho >= 24 || (tamanho >= 18.66 && peso >= 700);
      const ehSvg = el instanceof SVGElement;
      for (const bg of ehSvg ? fundos(el.closest('svg')!.parentElement!) : fundos(el)) {
        pares.push({
          onde: descrever(el),
          texto: (el.textContent ?? '').trim().slice(0, 40),
          fg: frente(ehSvg ? estilo.fill : estilo.color, bg),
          bg,
          minimo: grande ? 3 : 4.5,
        });
      }
    }

    // Marcas de pessoa: a cor da pessoa contra o fundo em volta (3:1).
    const MARCAS = '.mm-who--azul, .mm-who--rosa, .mm-dot--azul, .mm-dot--rosa, .mm-split__a, .mm-split__b, .mm-vsplit__a, .mm-vsplit__b, .mm-mini__a, .mm-mini__b, .mm-plastic--azul, .mm-plastic--rosa, .mm-dots__f, .mm-crow2__bar span';
    for (const el of Array.from(document.querySelectorAll(MARCAS))) {
      if (!el.checkVisibility() || el.clientWidth === 0) continue;
      const cor = getComputedStyle(el).backgroundColor;
      if (rgba(cor)[3] === 0) continue;
      for (const bg of fundos(el.parentElement!.closest('.mm-card, .mm-row, .mm-body, header, nav, main') ?? document.body)) {
        pares.push({ onde: descrever(el), texto: '(marca)', fg: frente(cor, bg), bg, minimo: 3 });
      }
    }
    for (const el of Array.from(document.querySelectorAll('.mm-chart__a, .mm-chart__b'))) {
      const bg = fundo(el.closest('.mm-card')!);
      pares.push({ onde: descrever(el), texto: '(barra do gráfico)', fg: frente(getComputedStyle(el).fill, bg), bg, minimo: 3 });
    }
    return pares;
  });
}

test.describe('TEMA-06: contraste das telas nos dois temas', () => {
  test.beforeEach(async () => {
    await semear({ realinharSenha: false });
  });

  test.afterAll(async () => {
    await definirTemaSalvo(CONTA_TSUYOSHI, null);
    await semear({ realinharSenha: false });
  });

  test('TEMA-06: o texto da linha hachurada (sem dono) é medido contra cada cor da hachura', async ({ page, context }) => {
    await definirTemaSalvo(CONTA_TSUYOSHI, 'claro');
    await context.clearCookies({ name: 'tema' });
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.goto('/lancamentos');
    await expect(page.locator('li.mm-hatch[data-lancamento="Posto Shell"]')).toBeVisible();
    const pares = await coletarPares(page);
    const fundosDoPosto = new Set(pares.filter((p) => p.texto === 'Posto Shell').map((p) => p.bg));
    // --card e --hatch do tema claro.
    expect(fundosDoPosto).toEqual(new Set([CARD_CLARO, HACHURA_CLARO]));
  });

  for (const tema of TEMAS) {
    for (const tela of TELAS) {
      test(`TEMA-06: ${tela.nome} no tema ${tema} -- todo texto e toda marca de pessoa passam no mínimo WCAG AA`, async ({ page, context }) => {
        await definirTemaSalvo(CONTA_TSUYOSHI, tema);
        await context.clearCookies({ name: 'tema' });
        if (tela.prep) await tela.prep();
        for (const largura of [1180, 375]) {
          await page.setViewportSize({ width: largura, height: 900 });
          await page.goto(tela.path);
          await page.waitForLoadState('networkidle');
          if (tela.acao) await tela.acao(page);
          await expect(page.locator('html')).toHaveClass(tema === 'escuro' ? /\bdark\b/ : /\blight\b/);

          const pares = await coletarPares(page);
          expect(pares.length).toBeGreaterThan(10);
          const falhas = pares
            .map((p) => ({ ...p, razao: contrastRatio(p.fg, p.bg) }))
            .filter((p) => p.razao < p.minimo)
            .map((p) => `${p.onde} "${p.texto}": ${p.fg} sobre ${p.bg} = ${p.razao.toFixed(2)}:1 (mínimo ${p.minimo}:1)`);
          expect([...new Set(falhas)], `${tela.nome} (${tema}, ${largura}px)`).toEqual([]);
        }
      });
    }
  }
});
