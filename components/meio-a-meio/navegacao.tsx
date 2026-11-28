'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarClock, CreditCard, Home, Receipt, Tag } from 'lucide-react';
import { salvarTema } from '@/server/perfil/salvar-tema';
import { BrandMark } from './marcadores';

// Navegação Meio a Meio (captures/inicio-claro.png, inicio-celular.png):
// barra no topo com selos de pendência, "Enviar fatura" e o botão de tema no
// computador; no celular, cabeçalho com marca, "Enviar fatura" e tema, e
// barra de abas embaixo.

const LINKS = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/lancamentos', label: 'Lançamentos', icon: Receipt },
  { href: '/cartoes', label: 'Cartões', icon: CreditCard },
  { href: '/categorias', label: 'Categorias', icon: Tag },
  { href: '/parcelas', label: 'Parcelas', icon: CalendarClock },
];

const MENSAGEM_FALHA_TEMA = 'Não foi possível salvar o tema. Ele vale só neste aparelho por enquanto.';
const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365;
const DURACAO_AVISO_MS = 6000;

function IconeLua() {
  return (
    <svg className="mm-tt__lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

function IconeSol() {
  return (
    <svg className="mm-tt__sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

// Lua no tema claro, sol no escuro (o CSS escolhe pela classe do <html>).
// Troca o tema na hora, sem recarregar (TEMA-02), grava o cookie neste
// aparelho e salva na conta (TEMA-03). Se salvar falhar, o tema fica e
// aparece o aviso de TEMA-05.
export function ThemeToggle() {
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => setAviso(null), DURACAO_AVISO_MS);
    return () => clearTimeout(timer);
  }, [aviso]);

  async function alternar() {
    const html = document.documentElement;
    const escuro = !html.classList.contains('dark');
    html.classList.toggle('dark', escuro);
    html.classList.toggle('light', !escuro);
    const tema = escuro ? 'escuro' : 'claro';
    document.cookie = `tema=${tema}; path=/; max-age=${UM_ANO_EM_SEGUNDOS}; samesite=lax`;

    try {
      const resultado = await salvarTema(tema);
      if (!resultado.ok) setAviso(resultado.message ?? MENSAGEM_FALHA_TEMA);
    } catch {
      setAviso(MENSAGEM_FALHA_TEMA);
    }
  }

  return (
    <>
      <button type="button" className="mm-tt" aria-label="Alternar tema claro/escuro" onClick={() => void alternar()}>
        <IconeLua />
        <IconeSol />
      </button>
      {aviso && (
        <div className="mm-toast" role="status">
          {aviso}
        </div>
      )}
    </>
  );
}

type NavegacaoProps = {
  pendentesCartoes?: number;
  pendentesLancamentos?: number;
};

// Só "Lançamentos" e "Cartões" têm selo de pendência.
export function Navegacao({ pendentesCartoes = 0, pendentesLancamentos = 0 }: NavegacaoProps) {
  const pathname = usePathname();
  const selo: Record<string, number> = { '/cartoes': pendentesCartoes, '/lancamentos': pendentesLancamentos };
  const ativo = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <header className="mm-top">
        <Link href="/" className="mm-top__marca">
          <BrandMark />
        </Link>
        <div className="mm-top__dir">
          <nav className="mm-nav" aria-label="Navegação principal">
            {LINKS.map((link) => {
              const n = selo[link.href] ?? 0;
              return (
                <Link key={link.href} href={link.href} aria-current={ativo(link.href) ? 'page' : undefined}>
                  {link.label}
                  {n > 0 && (
                    <span className="mm-cnt" aria-label={`${n} pendente(s)`}>
                      {n}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          {/* ENV-01: pílula de contorno no fim da navegação; ENV-06: no celular, ao lado do tema. */}
          <Link href="/upload" className="mm-up" aria-current={ativo('/upload') ? 'page' : undefined}>
            Enviar fatura
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <nav className="mm-tabbar" aria-label="Navegação">
        {LINKS.map((link) => {
          const Icone = link.icon;
          return (
            <Link key={link.href} href={link.href} aria-current={ativo(link.href) ? 'page' : undefined}>
              <span className="mm-tabbar__ic" aria-hidden="true">
                <Icone size={14} strokeWidth={2} />
              </span>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
