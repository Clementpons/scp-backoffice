-- AlterEnum
-- Ajout des types de stage RANDOVOL et CROSS.
-- Operation purement additive : aucune reecriture de table, aucune ligne
-- existante modifiee. Non reversible (PostgreSQL ne sait pas retirer une
-- valeur d'enum).
--
-- Note : l'ajout de plusieurs valeurs a un enum dans une meme migration
-- requiert PostgreSQL 12 ou superieur (Supabase : PG 15+). Les nouvelles
-- valeurs ne sont utilisees par aucune instruction de cette migration,
-- ce qui est la condition pour que le tout passe dans une transaction.
--
-- IF NOT EXISTS : filet de securite, la base etant partagee DEV/PROD.

ALTER TYPE "public"."StageType" ADD VALUE IF NOT EXISTS 'RANDOVOL';
ALTER TYPE "public"."StageType" ADD VALUE IF NOT EXISTS 'CROSS';

-- AlterEnum
ALTER TYPE "public"."StageBookingType" ADD VALUE IF NOT EXISTS 'RANDOVOL';
ALTER TYPE "public"."StageBookingType" ADD VALUE IF NOT EXISTS 'CROSS';
