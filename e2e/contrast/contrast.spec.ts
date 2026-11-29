import { expect, test } from '@playwright/test';
import { test as authTest } from '../fixtures/auth';
import { contrastRatio } from '../lib/wcag-contrast';
import { CONTA_TSUYOSHI } from '../seed/contas-teste';
import { definirTemaSalvo } from '../seed/tema-teste';

// Checa os pares texto/fundo (e borda/fundo) documentados em app/globals.css
// contra o mínimo WCAG AA aplicável, lendo os valores reais resolvidos no DOM
// (getComputedStyle em :root) -- não hardcoding os hex aqui, para que a
// suíte pegue drift de verdade se algum token mudar sem reverificação de
// contraste (o gap que motivou o achado pré-existente registrado em
// deferred-work.md > spec-snowui-paleta-de-cores.md).
//
// [ATUALIZADO Story 9.1] Todos os tokens abaixo são globais (:root) -- desde
// a migração para tema único sempre escuro não existe mais `@media
// prefers-color-scheme`, então qualquer rota pública serve para lê-los;
// /login evita depender da fixture de auth (e2e/fixtures/auth.ts) só para
// isto.

type ParDeContraste = {
  id: string;
  nome: string;
  fgVar: string;
  bgVar: string;
  minimo: number;
};

const PARES: ParDeContraste[] = [
  { id: 'accent-fg-on-accent', nome: 'accent-foreground sobre accent (botão primário)', fgVar: '--accent-foreground', bgVar: '--accent', minimo: 4.5 },
  { id: 'danger-on-surface', nome: 'danger sobre surface', fgVar: '--danger', bgVar: '--surface', minimo: 4.5 },
  { id: 'danger-on-background', nome: 'danger sobre background', fgVar: '--danger', bgVar: '--background', minimo: 4.5 },
  { id: 'accent-fg-on-pending', nome: 'accent-foreground sobre pending (.badge-pending)', fgVar: '--accent-foreground', bgVar: '--pending', minimo: 4.5 },
  { id: 'accent-fg-on-category-1', nome: 'accent-foreground sobre category-color-1 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-1', minimo: 4.5 },
  { id: 'accent-fg-on-category-2', nome: 'accent-foreground sobre category-color-2 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-2', minimo: 4.5 },
  { id: 'accent-fg-on-category-3', nome: 'accent-foreground sobre category-color-3 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-3', minimo: 4.5 },
  { id: 'accent-fg-on-category-4', nome: 'accent-foreground sobre category-color-4 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-4', minimo: 4.5 },
  { id: 'accent-fg-on-category-5', nome: 'accent-foreground sobre category-color-5 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-5', minimo: 4.5 },
  { id: 'accent-fg-on-category-6', nome: 'accent-foreground sobre category-color-6 (.category-icon)', fgVar: '--accent-foreground', bgVar: '--category-color-6', minimo: 4.5 },
  { id: 'muted-fg-on-background', nome: 'muted-foreground sobre background', fgVar: '--muted-foreground', bgVar: '--background', minimo: 4.5 },
  { id: 'muted-fg-on-surface', nome: 'muted-foreground sobre surface', fgVar: '--muted-foreground', bgVar: '--surface', minimo: 4.5 },
  // AD-014: o contorno que precisa ser identificável é o dos campos (--inp,
  // também --color-input); a linha --inb de cartões e divisórias é decorativa.
  { id: 'input-outline-on-surface', nome: 'contorno de campo (--inp) sobre surface (elemento gráfico)', fgVar: '--inp', bgVar: '--surface', minimo: 3.0 },
  { id: 'input-outline-on-background', nome: 'contorno de campo (--inp) sobre background (elemento gráfico)', fgVar: '--inp', bgVar: '--background', minimo: 3.0 },
  // Story 9.1 -- token novo (--surface-sidebar), exclusivo do chrome de
  // navegação (ver `--color-sidebar`/`.sidebar` em app/globals.css). Os
  // testes autenticados de sidebar abaixo já cobrem estados compostos
  // (hover/ativo, com camadas translúcidas); estes dois pares cobrem o
  // token cru contra os textos/bordas mais prováveis de renderizar sobre
  // ele em repouso (rótulo inativo/`--border` de separadores), sem
  // depender de sessão autenticada.
  { id: 'foreground-on-surface-sidebar', nome: 'foreground sobre surface-sidebar', fgVar: '--foreground', bgVar: '--surface-sidebar', minimo: 4.5 },
  { id: 'input-outline-on-surface-sidebar', nome: 'contorno de campo (--inp) sobre surface-sidebar (elemento gráfico)', fgVar: '--inp', bgVar: '--surface-sidebar', minimo: 3.0 },
  // Story 9.1 (achado do review adversarial) -- `--highlight` tem valor NOVO
  // nesta story (era calibrado contra fundos claro-médios que não existem
  // mais) e já é consumido em produção (card "Casal" de
  // lancamentos-view.tsx, bg-[var(--highlight)]!), mas nunca tinha um `PARES`
  // próprio -- só um comentário à mão em globals.css. Adicionado para que a
  // suíte pegue drift de verdade nesse par, mesmo princípio de todos os
  // outros tokens desta lista.
  { id: 'foreground-on-highlight', nome: 'foreground sobre highlight (card "Casal")', fgVar: '--foreground', bgVar: '--highlight', minimo: 4.5 },
];

const MODOS_DE_COR = ['light', 'dark'] as const;

// Gaps já conhecidos e documentados em
// bmad-output/implementation-artifacts/deferred-work.md (source_spec
// spec-snowui-paleta-de-cores.md) -- não são bug desta story (Boundaries ->
// Block If do spec-7-1-suite-qa-automatizada.md). Marcados com `test.fail()`
// abaixo: a suíte continua reportando o número real (documentando o baseline),
// mas não conta como falha nova/inesperada da suíte.
//
// Chaveado por `id` estável (não pelo `nome` em prosa, achado real do review
// adversarial -- reescrever o rótulo legível não pode dessincronizar
// silenciosamente esta lista da suíte).
//
// VAZIO desde a Story 9.1 (tema único, sempre escuro): os 3 gaps antigos
// (`accent-fg-on-pending::light` ~3.27:1, `border-on-surface::light`
// ~1.20:1, `border-on-background::light` ~1.26:1) existiam só no `:root`
// claro, que foi REMOVIDO -- `app/globals.css` não tem mais nenhum branch
// `prefers-color-scheme`, então os modos 'light'/'dark' emulados abaixo
// agora leem os MESMOS valores de :root (o único tema) e os 3 pares
// reverificados nesta story passam com folga (12.01:1, 5.30:1, 5.89:1
// respectivamente) -- nenhum gap sobrevive à migração. Mantido como `Set`
// vazio (não removido) para preservar o mecanismo caso um gap real e novo
// apareça no futuro.
const GAPS_CONHECIDOS = new Set<string>([]);

// Mistura manual alpha-sobre-fundo -- `getComputedStyle` reporta a cor
// especificada (`rgba(r,g,b,a)`), não o resultado já compositado contra o
// fundo, então uma checagem ingênua de `color` vs `background-color`
// ignoraria qualquer opacidade <1 e reportaria um contraste otimista demais.
// Necessário para o teste abaixo (achado real do review adversarial da
// Story 7.9: `text-destructive/90` no `AlertDescription` reduzia o
// contraste real para ~4.06:1 no escuro, abaixo do mínimo AA, mas nenhum
// par de `PARES` acima (que só lê variáveis CSS cruas, sem alpha) pegava
// isso).
function blendAlphaSobreFundo(corComAlpha: string, corDeFundo: string): string {
  const match = corComAlpha.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!match) throw new Error(`Cor com alpha não reconhecida: "${corComAlpha}"`);
  const [, r, g, b, a] = match;
  const alpha = a === undefined ? 1 : Number(a);
  if (alpha >= 1) return corComAlpha;

  const bgMatch = corDeFundo.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!bgMatch) throw new Error(`Cor de fundo não reconhecida: "${corDeFundo}"`);
  const [, bgR, bgG, bgB, bgA] = bgMatch;
  // Achado real do review adversarial (Edge Case Hunter): esta função
  // assumia fundo sempre opaco -- o `Card`/`Alert` deste projeto sempre
  // resolvem pra uma cor sólida (nunca transparente), então essa premissa
  // já é verdadeira hoje, mas falhar alto (em vez de misturar errado em
  // silêncio) é mais seguro que assumir opacidade 1 sem checar.
  if (bgA !== undefined && Number(bgA) < 1) {
    throw new Error(
      `Fundo não-opaco não suportado por este helper (alpha=${bgA}): "${corDeFundo}". Composição contra um segundo fundo (ex.: o body) precisaria ser implementada explicitamente.`,
    );
  }

  const blend = (fg: number, bg: number) => Math.round(alpha * fg + (1 - alpha) * bg);
  return `rgb(${blend(Number(r), Number(bgR))}, ${blend(Number(g), Number(bgG))}, ${blend(Number(b), Number(bgB))})`;
}

for (const colorScheme of MODOS_DE_COR) {
  test.describe(`contraste WCAG AA -- modo ${colorScheme}`, () => {
    test(`Alert destructive: texto sobre o próprio fundo (mínimo 4.5:1)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.route('**/auth/v1/token**', async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid login credentials' }),
        });
      });
      await page.goto('/login');
      await page.getByLabel('E-mail').fill('usuario-inexistente@example.com');
      await page.getByLabel('Senha').fill('senha-incorreta-123');
      await page.getByRole('button', { name: 'Entrar' }).click();

      const alertDescription = page.locator('[data-slot="alert-description"]').first();
      await expect(alertDescription).toBeVisible();

      const { fg, bg } = await alertDescription.evaluate((el) => {
        // Tailwind v4 resolve modificadores de opacidade (`/90`) via
        // `color-mix()`, que o Chromium computa e reporta em `oklab()`, não
        // `rgb()`/`rgba()` -- um parser de regex simples não entende esse
        // formato. Normaliza para `rgb()` de verdade desenhando a cor num
        // canvas 1x1 e lendo o pixel de volta (o navegador faz a conversão
        // de espaço de cor por nós, funciona para qualquer sintaxe CSS de
        // cor válida, não só oklab).
        function paraRgb(cor: string): string {
          // Achado real do review adversarial (Edge Case Hunter): o navegador
          // ignora silenciosamente `fillStyle` inválido e mantém o valor
          // anterior (preto opaco por padrão) -- sem checar antes, uma cor
          // computada em formato inesperado normalizaria pra preto em vez de
          // falhar alto, mascarando um erro de verdade como um resultado de
          // contraste plausível (mas errado).
          if (!CSS.supports('color', cor)) {
            throw new Error(`Cor computada não reconhecida pelo navegador: "${cor}"`);
          }
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
          ctx.fillStyle = cor;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a / 255})`;
        }

        const cs = getComputedStyle(el);
        const alertEl = el.closest('[data-slot="alert"]');
        return {
          fg: paraRgb(cs.color),
          bg: paraRgb(alertEl ? getComputedStyle(alertEl).backgroundColor : getComputedStyle(document.body).backgroundColor),
        };
      });

      const fgEfetivo = blendAlphaSobreFundo(fg, bg);
      const ratio = contrastRatio(fgEfetivo, bg);

      expect(
        ratio,
        `Alert destructive (${colorScheme}): ${fg} (efetivo ${fgEfetivo}) sobre ${bg} = ${ratio.toFixed(2)}:1, mínimo exigido 4.5:1`,
      ).toBeGreaterThanOrEqual(4.5);
    });

    for (const par of PARES) {
      const chaveGap = `${par.id}::${colorScheme}`;
      const isGapConhecido = GAPS_CONHECIDOS.has(chaveGap);

      test(`${par.nome} (mínimo ${par.minimo}:1)`, async ({ page }) => {
        test.fail(
          isGapConhecido,
          'Gap de contraste pré-existente e já documentado em deferred-work.md -- não é bug desta story, só baseline.',
        );

        await page.emulateMedia({ colorScheme });
        await page.goto('/login');

        const [fg, bg] = await page.evaluate(
          ([fgVar, bgVar]) => {
            const estilos = getComputedStyle(document.documentElement);
            return [estilos.getPropertyValue(fgVar).trim(), estilos.getPropertyValue(bgVar).trim()];
          },
          [par.fgVar, par.bgVar] as [string, string],
        );

        const ratio = contrastRatio(fg, bg);

        expect(
          ratio,
          `${par.nome} (${colorScheme}): ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1, mínimo exigido ${par.minimo}:1`,
        ).toBeGreaterThanOrEqual(par.minimo);
      });
    }
  });
}

// Navegação Meio a Meio (T33): barra do topo no computador e barra de abas no
// celular, nos dois temas. O tema vem do perfil da conta de teste (o botão de
// lua/sol salva lá), não da preferência do aparelho. Precisa da sessão
// autenticada (fixture `../fixtures/auth`), porque a navegação só existe no
// grupo `(app)`.
const VIEWPORT_MOBILE = { width: 375, height: 800 };
const VIEWPORT_DESKTOP = { width: 1280, height: 800 };
const TEMA_DO_MODO = { light: 'claro', dark: 'escuro' } as const;

for (const colorScheme of MODOS_DE_COR) {
  authTest.describe(`contraste WCAG AA -- navegação -- modo ${colorScheme}`, () => {
    authTest.beforeEach(async ({ context }) => {
      await definirTemaSalvo(CONTA_TSUYOSHI, TEMA_DO_MODO[colorScheme]);
      await context.clearCookies({ name: 'tema' });
    });

    authTest.afterAll(async () => {
      await definirTemaSalvo(CONTA_TSUYOSHI, null);
    });

    async function corDoElemento(locator: import('@playwright/test').Locator) {
      return locator.evaluate((el) => {
        // Normaliza qualquer cor CSS para rgb() desenhando num canvas 1x1, e
        // compõe as camadas translúcidas de fundo até a primeira opaca.
        function paraRgb(cor: string): string {
          if (!CSS.supports('color', cor)) {
            throw new Error(`Cor computada não reconhecida pelo navegador: "${cor}"`);
          }
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
          ctx.fillStyle = cor;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a / 255})`;
        }

        const camadas: string[] = [];
        let no: Element | null = el;
        while (no) {
          const corNormalizada = paraRgb(getComputedStyle(no).backgroundColor);
          const [, , , , a] = corNormalizada.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/) ?? [];
          const alpha = a === undefined ? 1 : Number(a);
          if (alpha > 0) {
            camadas.push(corNormalizada);
            if (alpha >= 1) break;
          }
          no = no.parentElement;
        }
        camadas.reverse();

        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        for (const camada of camadas) {
          ctx.fillStyle = camada;
          ctx.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return { fg: paraRgb(getComputedStyle(el).color), bg: `rgb(${r}, ${g}, ${b})` };
      });
    }

    async function esperarContraste(locator: import('@playwright/test').Locator, rotulo: string) {
      const { fg, bg } = await corDoElemento(locator);
      const ratio = contrastRatio(fg, bg);
      expect(ratio, `${rotulo} (${colorScheme}): ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1, mínimo exigido 4.5:1`).toBeGreaterThanOrEqual(4.5);
    }

    authTest('barra do topo: item ativo, texto sobre o próprio fundo (mínimo 4.5:1)', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_DESKTOP);
      await page.goto('/categorias');
      const ativo = page.getByRole('navigation', { name: 'Navegação principal' }).locator('a[aria-current="page"]');
      await expect(ativo).toHaveText('Categorias');
      await esperarContraste(ativo, 'barra do topo, ativo');
    });

    authTest('barra do topo: item inativo em hover, texto sobre o próprio fundo (mínimo 4.5:1)', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_DESKTOP);
      await page.goto('/categorias');
      const inativo = page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Parcelas' });
      await esperarContraste(inativo, 'barra do topo, inativo');
      await inativo.hover();
      await esperarContraste(inativo, 'barra do topo, inativo em hover');
    });

    authTest('barra do topo: selo de pendência e "Enviar fatura" (mínimo 4.5:1)', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_DESKTOP);
      await page.goto('/categorias');
      const selo = page.getByRole('navigation', { name: 'Navegação principal' }).locator('.mm-cnt').first();
      if (await selo.count()) await esperarContraste(selo, 'selo de pendência');
      await esperarContraste(page.getByRole('banner').getByRole('link', { name: 'Enviar fatura' }), '"Enviar fatura"');
    });

    authTest('barra de abas do celular: item ativo e inativo (mínimo 4.5:1)', async ({ page }) => {
      await page.setViewportSize(VIEWPORT_MOBILE);
      await page.goto('/categorias');
      const abas = page.getByRole('navigation', { name: 'Navegação', exact: true });
      await esperarContraste(abas.locator('a[aria-current="page"]'), 'aba ativa');
      await esperarContraste(abas.getByRole('link', { name: 'Parcelas' }), 'aba inativa');
    });
  });
}