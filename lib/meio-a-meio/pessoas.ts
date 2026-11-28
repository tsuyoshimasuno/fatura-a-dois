import { primeiroNome } from '@/lib/pessoa';

// PES-06/PES-07: o nome salvo no perfil vence; sem nome salvo (ou só
// espaços), vale o nome derivado do e-mail.
export function nomeExibicao(perfil: { nomeExibicao: string | null } | null | undefined, email: string): string {
  return perfil?.nomeExibicao?.trim() || primeiroNome(email);
}

// Inicial do marcador de pessoa (PES-02).
export function inicial(nome: string): string {
  return nome.trim().charAt(0).toUpperCase();
}

// Artigo antes do nome ("Onde o Tsuyoshi gastou", "É da Milena"), pela cor
// da conta: azul é o Tsuyoshi e rosa é a Milena (AD-010).
export function artigo(cor: 'azul' | 'rosa'): 'o' | 'a' {
  return cor === 'azul' ? 'o' : 'a';
}
