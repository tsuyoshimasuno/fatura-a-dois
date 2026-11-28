CREATE TABLE "perfil" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"nome_exibicao" text,
	"cor" text NOT NULL,
	"tema" text,
	CONSTRAINT "perfil_cor_unique" UNIQUE("cor"),
	CONSTRAINT "perfil_cor_valida" CHECK ("perfil"."cor" IN ('azul', 'rosa')),
	CONSTRAINT "perfil_tema_valido" CHECK ("perfil"."tema" IS NULL OR "perfil"."tema" IN ('claro', 'escuro'))
);
--> statement-breakpoint
ALTER TABLE "categoria" ADD COLUMN "icone_revisar" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "perfil" ADD CONSTRAINT "perfil_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;