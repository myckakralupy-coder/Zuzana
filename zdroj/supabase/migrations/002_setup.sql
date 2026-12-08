-- Nastavení po založení databáze (spuštěno 8. 12. 2026 v SQL editoru projektu zuzcin-den).
-- Povolený účet, kontakt pro upozornění, tajný klíč pro cron (vzniká přímo v databázi) a plánované úlohy.
insert into public.allowlist(email) values ('zuzana.meskanova@fnmotol.cz') on conflict do nothing;
insert into public.app_config(key, value) values ('vapid_subject', 'https://myckakralupy-coder.github.io/Zuzana/')
  on conflict (key) do update set value = excluded.value;
select public.zd_set_secret('zd_cron_secret', encode(extensions.gen_random_bytes(32), 'hex'));

-- upomínky každou minutu (funkce send-reminders si při prvním běhu sama vytvoří klíče VAPID)
select cron.schedule('zd-send-reminders', '* * * * *', $cron$
  select net.http_post(
    url := 'https://xmooikwmmnzpqwfckflg.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', public.zd_get_secret('zd_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 15000);
$cron$);
-- denní kopie šifrovaných dat (14 dní)
select cron.schedule('zd-snapshots', '17 2 * * *', $cron$ select public.take_snapshots(); $cron$);

-- Další povolený e-mail (např. nový pracovní účet): insert into public.allowlist(email) values ('nekdo@fnmotol.cz');
