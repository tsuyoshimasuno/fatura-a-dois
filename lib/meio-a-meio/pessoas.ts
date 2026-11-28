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
