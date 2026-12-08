# Zuzčin den

Soukromá aplikace koordinátorky onkologické péče (Chirurgická klinika 2. LF UK a FN Motol):
Dnes, Zápisník s upomínkami, Příručka „Co dělat, když…“, Akademie, Adresář, Šablony a napojení na Excel.

- Aplikace: https://myckakralupy-coder.github.io/Zuzana/
- V kořeni repozitáře je sestavená aplikace (GitHub Pages), zdrojové soubory jsou ve složce `zdroj/`.
- Data se šifrují přímo v zařízení. Server (Supabase, projekt zuzcin-den, Frankfurt) ukládá jen zašifrované bloky a časy upomínek.
- Registrovat se může jen e-mail z tabulky allowlist (zuzana.meskanova@fnmotol.cz).
- V aplikaci nejsou jména pacientů, jen kódy (MA-012, PR-003, PA-001).

Sestavení: `cd zdroj && npm install && ZD_SUPABASE_URL=… ZD_SUPABASE_KEY=… node build.mjs`, obsah `dist/` patří do kořene repozitáře.
