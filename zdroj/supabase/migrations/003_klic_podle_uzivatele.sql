-- 003 · Klíč položek a upomínek je (uživatel, id), ne jen id.
-- Proč: některá ID jsou stejná u všech uživatelů – nastavení (pevné ID) a automatická
-- upozornění, onkoboardové seznamy a „uzavřený den“ (ID se počítá z textu, aby ho všechna
-- zařízení jednoho člověka spočítala stejně). S klíčem jen podle id by druhý účet narazil
-- na řádek prvního, zápis by odmítla ochrana řádků a s ním celá dávka synchronizace.
alter table public.vault_items drop constraint vault_items_pkey;
alter table public.vault_items add constraint vault_items_pkey primary key (user_id, id);
alter table public.reminders drop constraint reminders_pkey;
alter table public.reminders add constraint reminders_pkey primary key (user_id, item_id);
