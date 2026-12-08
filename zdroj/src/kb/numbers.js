// Důležitá čísla v nemocnici. V textech Příručky je {{klic}}. Hodnotu doplní Zuzka v Nastavení (uloží se šifrovaně).
// Výchozí hodnoty jsou jen ty, které FN Motol zveřejňuje na webu (seznam linek, 12/2026) – a i ty je dobré ověřit.
// Interní linku XXXX lze z mobilu volat jako 224 43X XXX.
export const HOSP_GROUPS = [
  ['krize', 'Krize a bezpečí'],
  ['lekari', 'Lékaři a tým'],
  ['pracoviste', 'Pracoviště'],
  ['podpora', 'Podpůrné služby'],
  ['provoz', 'Provoz, IT a úřady nemocnice'],
];
export const HOSP_NUMBERS = [
  { key: 'kpr', g: 'krize', label: 'Resuscitační tým (KPR) – interní číslo', hint: 'Nejdůležitější číslo. Zjisti ho hned první den (vedoucí, nástěnka, intranet).' },
  { key: 'ostraha', g: 'krize', label: 'Ostraha / bezpečnostní služba', hint: 'Agresivní člověk, krádež, podezřelá osoba.' },
  { key: 'pozar', g: 'krize', label: 'Hlášení požáru uvnitř nemocnice', hint: 'Podle požárních poplachových směrnic na tvém pracovišti. Vždy platí i 150.' },
  { key: 'urgent', g: 'krize', label: 'Urgentní příjem – dospělí (nonstop)', def: '224 436 767', hint: 'Linka 6767 (veřejný seznam linek FN Motol).' },
  { key: 'ustredna', g: 'krize', label: 'Spojovatelka FN Motol', def: '224 431 111' },
  { key: 'lekar_sluzba', g: 'lekari', label: 'Lékař ve službě – chirurgie', hint: 'Kdo řeší akutní stav pacienta mimo pracovní dobu.' },
  { key: 'garant_prs', g: 'lekari', label: 'Lékař/ka garant – prs' },
  { key: 'garant_kolorektum', g: 'lekari', label: 'Lékař/ka garant – kolorektum' },
  { key: 'garant_pankreas', g: 'lekari', label: 'Lékař/ka garant – pankreas' },
  { key: 'vedouci', g: 'lekari', label: 'Tvoje nadřízená / nadřízený' },
  { key: 'mdt', g: 'lekari', label: 'Organizace onkoboardu (MDT) / sekretariát' },
  { key: 'sestra_amb', g: 'lekari', label: 'Staniční / ambulantní sestra kliniky' },
  { key: 'mamo', g: 'pracoviste', label: 'Mamologická poradna (út, pá)', def: '224 434 182', hint: 'Linka 4182.' },
  { key: 'prokto', g: 'pracoviste', label: 'Proktologická poradna (po, st)', def: '224 434 182', hint: 'Linka 4182.' },
  { key: 'onko', g: 'pracoviste', label: 'Onkologická klinika – objednání', def: '224 434 760', hint: 'Linka 4760.' },
  { key: 'zobraz', g: 'pracoviste', label: 'Klinika zobrazovacích metod (RTG, CT, MR, UZ)', def: '224 438 133', hint: 'Linky 8133, 8124.' },
  { key: 'nuklearni', g: 'pracoviste', label: 'Klinika nukleární medicíny (PET/CT, scintigrafie)', def: '224 434 626', hint: 'Linka 4626.' },
  { key: 'endoskopie', g: 'pracoviste', label: 'Endoskopie (koloskopie, EUS, ERCP)' },
  { key: 'patologie', g: 'pracoviste', label: 'Ústav patologie' },
  { key: 'pacs', g: 'pracoviste', label: 'Import externích snímků do PACS' },
  { key: 'diabeto', g: 'pracoviste', label: 'Diabetologické centrum', def: '224 434 082', hint: 'Linka 4082.' },
  { key: 'rehab', g: 'pracoviste', label: 'Klinika rehabilitace (lymfoterapie)', def: '224 439 283', hint: 'Linka 9283.' },
  { key: 'radioterapie', g: 'pracoviste', label: 'Radioterapie' },
  { key: 'socialni', g: 'podpora', label: 'Zdravotně-sociální pracovnice', def: '224 431 172', hint: 'Podle webu FN Motol má na starosti i Onkologickou kliniku. Zjisti, kdo má Chirurgickou kliniku.' },
  { key: 'psycholog', g: 'podpora', label: 'Psycholog / psychoonkolog' },
  { key: 'paliativa', g: 'podpora', label: 'Konziliární tým podpůrné a paliativní péče (dospělí)' },
  { key: 'nutricni', g: 'podpora', label: 'Nutriční terapeut/ka' },
  { key: 'stomie', g: 'podpora', label: 'Stomická sestra / stomická poradna' },
  { key: 'genetika', g: 'podpora', label: 'Genetické poradenství' },
  { key: 'kaplan', g: 'podpora', label: 'Nemocniční kaplan' },
  { key: 'tlumoc', g: 'podpora', label: 'Tlumočení (cizí jazyky, znakový jazyk)' },
  { key: 'doprava', g: 'podpora', label: 'Doprava pacientů (ZDS) – kdo objednává' },
  { key: 'it', g: 'provoz', label: 'IT helpdesk' },
  { key: 'dpo', g: 'provoz', label: 'Pověřenec pro ochranu osobních údajů (DPO)' },
  { key: 'kvalita', g: 'provoz', label: 'Hlášení nežádoucích událostí / oddělení kvality' },
  { key: 'stiznosti', g: 'provoz', label: 'Stížnosti a práva pacientů' },
  { key: 'pravni', g: 'provoz', label: 'Právní oddělení' },
  { key: 'media', g: 'provoz', label: 'Tiskové oddělení / komunikace' },
  { key: 'zavodni', g: 'provoz', label: 'Pracovnělékařská služba (závodní lékař)' },
  { key: 'bozp', g: 'provoz', label: 'BOZP – hlášení pracovního úrazu' },
  { key: 'dokumentace', g: 'provoz', label: 'Výpisy a kopie zdravotnické dokumentace' },
  { key: 'prijem', g: 'provoz', label: 'Příjem / registrace pacientů, pojištění' },
];
export const HOSP_BY_KEY = Object.fromEntries(HOSP_NUMBERS.map((n) => [n.key, n]));

/** Interní linka (4 číslice) → celé číslo FN Motol. */
export function lineToPhone(s) {
  const d = (s || '').replace(/\D/g, '');
  if (/^\d{4}$/.test(d)) return `224 43${d[0]} ${d.slice(1)}`;
  return (s || '').trim();
}
export function telHref(s) {
  let d = lineToPhone(s).replace(/[^\d+]/g, '');
  if (/^\d{9}$/.test(d)) d = '+420' + d;
  return 'tel:' + d;
}
