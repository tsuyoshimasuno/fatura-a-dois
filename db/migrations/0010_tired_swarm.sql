ALTER TABLE "lancamento" DROP CONSTRAINT "lancamento_responsavel_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "lancamento" DROP CONSTRAINT "lancamento_repassado_por_users_id_fk";
--> statement-breakpoint
ALTER TABLE "lancamento" DROP COLUMN "responsavel_id";--> statement-breakpoint
ALTER TABLE "lancamento" DROP COLUMN "repassado_por";--> statement-breakpoint
ALTER TABLE "lancamento" DROP COLUMN "repassado_em";