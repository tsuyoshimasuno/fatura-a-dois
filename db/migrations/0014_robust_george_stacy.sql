ALTER TABLE "categoria" ALTER COLUMN "icone" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "categoria_icone_ativa_idx" ON "categoria" USING btree ("icone") WHERE removido_em is null;