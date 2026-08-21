ALTER TABLE "lancamento" ADD COLUMN "divisao_para_id" uuid;--> statement-breakpoint
ALTER TABLE "lancamento" ADD COLUMN "divisao_valor_centavos" integer;--> statement-breakpoint
ALTER TABLE "lancamento" ADD COLUMN "dividido_por" uuid;--> statement-breakpoint
ALTER TABLE "lancamento" ADD COLUMN "dividido_em" timestamp;--> statement-breakpoint
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_divisao_para_id_users_id_fk" FOREIGN KEY ("divisao_para_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_dividido_por_users_id_fk" FOREIGN KEY ("dividido_por") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;