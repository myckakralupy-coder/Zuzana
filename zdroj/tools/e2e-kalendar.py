"""Test kalendáře, karty pacienta, osobních úkolů, upozornění a instalace (Playwright, vymyšlená data).
Screenshoty do /tmp/shots2, chyby z konzole na výstup."""
import os, json
from playwright.sync_api import sync_playwright

URL = os.environ.get('URL', 'http://127.0.0.1:8765/')
XLSX = os.environ.get('XLSX', '/tmp/zd-test/test_v21.xlsx')
OUT = os.environ.get('OUT', '/tmp/shots2')
CLEAN = os.environ.get('CLEAN') == '1'  # obrázky pro ukázku: bez hlášek (toast), mobil jen jedna obrazovka
os.makedirs(OUT, exist_ok=True)
errors = []
PW = 'Testovací heslo pro zkoušku 42'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

def shot(page, name, full=False):
    page.wait_for_timeout(300)
    if CLEAN:
        page.add_style_tag(content='.toast{display:none!important}')
        if page.viewport_size and page.viewport_size['width'] < 500:
            full = False
    page.screenshot(path=f'{OUT}/{name}.png', full_page=full)

def setup_vault(page):
    page.goto(URL)
    page.wait_for_selector('text=Založit trezor', timeout=15000)
    pw = page.locator('input[type=password]')
    pw.nth(0).fill(PW); pw.nth(1).fill(PW)
    page.click('text=Založit trezor')
    page.wait_for_selector('text=Záchranný klíč', timeout=30000)
    page.check('text=Klíč mám bezpečně uložený')
    page.click('text=Pokračovat')
    page.wait_for_selector('text=Zapiš si', timeout=15000)

def add_event(page, code, cat, title, date, time, place, remind):
    page.goto(URL + '#/kalendar')
    page.wait_for_selector('.cal-toolbar')
    page.click('.page-head .btn.primary')
    page.wait_for_selector('.modal')
    if code is None:
        page.click('.modal .seg >> text=Osobní')
    else:
        if code:
            page.fill('.modal input[placeholder="MA-012"]', code)
        page.click(f'.modal .seg.small >> text={cat}')
    page.fill('.modal input[placeholder^="Např. "]', title)
    page.fill('.modal input[type=date]', date)
    if time:
        page.fill('.modal input[type=time]', time)
    if place:
        page.fill('.modal input[placeholder^="Např. Radio"], .modal .field:has-text("Kde") input', place)
    page.select_option('.modal select', label=remind)
    page.click('.modal-foot >> text=Uložit')
    page.wait_for_timeout(250)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--lang=cs-CZ'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 900}, locale='cs-CZ', timezone_id='Europe/Prague', bypass_csp=CLEAN)
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errors.append(f'[pageerror] {e}'))
    setup_vault(page)

    # Excel s vymyšlenými pacienty
    page.goto(URL + '#/excel')
    page.wait_for_selector('text=Načíst Excel')
    page.set_input_files('input[type=file]', XLSX)
    page.wait_for_selector('text=Uložit do aplikace', timeout=30000)
    page.click('text=Uložit do aplikace')
    page.wait_for_timeout(800)

    # termíny
    add_event(page, 'MA-003', 'Kontrola', 'Sdělení výsledků', '2026-12-09', '15:30', 'Ambulance chirurgie, pavilon D', '15 minut předem')
    add_event(page, 'PR-002', 'Operace', 'Operace', '2026-12-16', '07:00', 'Sál 3', 'Den předem')
    add_event(page, 'PA-001', 'Onkoboard', 'Onkoboard', '2026-12-18', '14:00', 'Zasedačka chirurgie', 'Hodinu předem')
    add_event(page, '', 'Jiné', 'Porada koordinátorů', '2026-12-10', '08:00', '', 'Bez upozornění')
    add_event(page, None, '', 'Zubař', '2026-12-11', '16:00', '', 'Hodinu předem')
    add_event(page, None, '', 'Vánoční večírek', '2026-12-18', '18:00', '', 'Bez upozornění')
    print('Termíny uložené')

    # karta pacienta: poznámka, která vyskočí, a úkol s upomínkou
    page.goto(URL + '#/pacient/MA-003')
    page.wait_for_selector('.quick-note')
    page.fill('.quick-note textarea', 'Volat jen dceři – pacientka špatně slyší.')
    page.check('.quick-note input[type=checkbox]')
    page.click('.quick-note >> text=Uložit poznámku')
    page.wait_for_timeout(300)
    page.goto(URL + '#/pacient/MA-001')
    page.wait_for_selector('.pt-actions')
    page.click('.pt-actions >> text=Úkol s upomínkou')
    page.fill('.modal input[placeholder^="Např. Zavolat"]', 'Zkontrolovat, jestli dorazil výsledek MR')
    page.fill('.modal input[type=date]', '2026-12-10')
    page.fill('.modal input[type=time]', '14:00')
    page.click('.modal-foot >> text=Uložit')
    page.wait_for_timeout(300)

    # osobní úkol s opakováním
    page.goto(URL + '#/zapisnik')
    page.wait_for_selector('.page-head')
    page.click('.seg >> text=Osobní')
    page.click('.page-head >> text=Nový')
    page.fill('.modal input[placeholder^="Např. Vyzvednout"]', 'Zalít květiny')
    page.fill('.modal input[type=date]', '2026-12-09')
    page.fill('.modal input[type=time]', '18:00')
    page.select_option('.modal select', label='Každý týden')
    page.click('.modal-foot >> text=Uložit')
    page.wait_for_timeout(300)
    shot(page, '38-zapisnik-osobni')
    page.click('.note-row .tick')
    page.wait_for_timeout(400)
    print('Opakovaný úkol po odškrtnutí:', page.inner_text('.note-row .note-meta').replace('\n', ' '))
    print('Toast:', page.inner_text('.toast') if page.locator('.toast').count() else '-')

    # kalendář
    page.goto(URL + '#/kalendar?v=mesic&d=2026-12-09')
    page.wait_for_selector('.cal-month')
    shot(page, '31-kalendar-mesic', full=True)
    page.click('.cal-cell[aria-label^="čtvrtek 10. prosince"]')
    page.wait_for_timeout(200)
    print('Čtvrtek 10. 12.:', page.inner_text('.cal-day').replace('\n', ' | ')[:400])
    shot(page, '32-kalendar-den', full=True)
    page.click('.seg >> text=Týden')
    page.wait_for_selector('.cal-week')
    shot(page, '33-kalendar-tyden', full=True)
    page.click('.seg >> text=Seznam')
    page.wait_for_selector('.cal-agenda')
    shot(page, '34-kalendar-seznam', full=True)
    page.fill('.cal-q input', 'PA')
    page.wait_for_timeout(200)
    print('Filtr PA:', page.inner_text('.cal-agenda').replace('\n', ' | ')[:300])
    page.fill('.cal-q input', '')
    page.click('.page-head .btn.primary')
    page.click('.modal .seg.small >> text=Vyšetření')
    page.wait_for_timeout(150)
    shot(page, '40-novy-termin')
    page.keyboard.press('Escape')

    # pacienti
    page.goto(URL + '#/pacienti')
    page.wait_for_selector('.pt-card')
    shot(page, '35-pacienti', full=True)
    page.goto(URL + '#/pacient/MA-003')
    page.wait_for_selector('.pop-note', timeout=5000)
    print('Vyskakovací poznámka:', page.inner_text('.pop-note').replace('\n', ' | '))
    shot(page, '36-pacient-popup')
    page.click('.modal-foot >> text=Rozumím')
    page.wait_for_timeout(200)
    shot(page, '37-pacient-karta', full=True)

    # upozornění a Dnes
    page.goto(URL + '#/nastaveni/upozorneni')
    page.wait_for_selector('text=Kdy smí chodit')
    page.fill('input[type=time] >> nth=1', '19:00')
    page.click('.page-head >> text=Uložit')
    page.wait_for_timeout(300)
    shot(page, '39-upozorneni', full=True)
    page.goto(URL + '#/')
    page.wait_for_selector('text=Dnes v kalendáři')
    shot(page, '30-dnes', full=True)

    # mobil (stejná data, užší okno)
    page.set_viewport_size({'width': 390, 'height': 844})
    page.goto(URL + '#/')
    page.wait_for_timeout(500)
    shot(page, '41-m-dnes', full=True)
    page.goto(URL + '#/kalendar?v=mesic&d=2026-12-10')
    page.wait_for_selector('.cal-month')
    shot(page, '42-m-kalendar', full=True)
    page.goto(URL + '#/kalendar?v=tyden&d=2026-12-09')
    page.wait_for_selector('.cal-week')
    shot(page, '43-m-kalendar-tyden', full=True)
    page.goto(URL + '#/pacienti')
    page.wait_for_selector('.pt-card')
    shot(page, '45-m-pacienti', full=True)
    page.goto(URL + '#/pacient/MA-003')
    page.wait_for_selector('.pop-note')
    shot(page, '44-m-pacient-popup')
    page.click('.modal-foot >> text=Rozumím')
    shot(page, '44b-m-pacient-karta', full=True)
    page.goto(URL + '#/nastaveni/upozorneni')
    page.wait_for_selector('text=Kdy smí chodit')
    shot(page, '46-m-upozorneni', full=True)

    # iPhone v Safari: tip na instalaci a návod
    ip = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='cs-CZ', user_agent=IPHONE, bypass_csp=CLEAN)
    ipp = ip.new_page()
    ipp.on('pageerror', lambda e: errors.append(f'[pageerror iphone] {e}'))
    ipp.goto(URL)
    ipp.wait_for_selector('text=Založit trezor', timeout=15000)
    shot(ipp, '47-iphone-setup', full=True)
    ipp.click('.setup-install button')
    ipp.wait_for_selector('.install-steps')
    shot(ipp, '48-iphone-navod')
    b.close()

print('\nKONZOLE:', json.dumps(errors[:30], ensure_ascii=False, indent=1) if errors else 'bez chyb')
