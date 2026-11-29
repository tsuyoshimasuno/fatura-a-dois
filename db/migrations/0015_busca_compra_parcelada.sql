DROP INDEX "compra_parcelada_chave_idx";--> statement-breakpoint
CREATE INDEX "compra_parcelada_busca_idx" ON "compra_parcelada" USING btree ("cartao_id","valor_parcela_centavos","total_parcelas");