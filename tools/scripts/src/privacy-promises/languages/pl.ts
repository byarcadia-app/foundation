import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const pl: Phrasebook = {
  parts: {
    on: "na (?:(?:tym|twoim|swoim) )?(?:iphon(?:e?'?ie|e)|ipadzie|telefonie|smartfonie|urządzeniu)",
    of: "(?:(?:tego|twojego|swojego) )?(?:iphone'?a|ipada|telefonu|smartfona|urządzenia)",
    it: "(?:(?:ten|twój|to|twoje|tego|twojego) )?(?:iphone'?a?|ipada?|telefon|smartfon|urządzenie)",
    // "Zostanie zapisany" is the passive: it says what happens, not what stays.
    your: "(?:twoich|twojego|twojej|twoje)",
    stays: "(?:po)?zosta(?:je|ją|(?:nie|ną)(?! \\p{L}{3,}[nt][yaei](?!\\p{L})))",
    crash: "raport\\p{L}* o (?:błęd|awari)\\p{L}+",
    report: "(?:raport\\p{L}*|statystyk\\p{L}*|licznik\\p{L}*)",
    contains: "(?:zawiera(?:ją)?|wskazuj[eą]|podaj[eą]|zdradza(?:ją)?|obejmuj[eą])",
  },
  phrases: {
    stays: [
      "<stays> ..3 <on>",
      "<on> <stays>",
      "<on> ..12 <stays> na nim",
      "<on> ..12 na nim <stays>",
      "(?:zapis\\p{L}+|przechow\\p{L}+|trzyma\\p{L}*|przetwarza\\p{L}*|są|jest) ..3 (?:tylko|wyłącznie|jedynie) <on>",
      "wszystko (?:dzieje się|odbywa się|działa) ..1 <on>",
    ],
    leaves: [
      "nie (?:opuszcza|opuszczają|opuści|opuszczą) ..1 <of>",
      "nie (?:wychodzi|wychodzą) z <of>",
      "nie (?:wychodzi|wychodzą|trafia|trafiają) ..1 poza <it>",
      "bez opuszczania <of>",
      "opuszcza(?:ją)? <it> (?:tylko|dopiero)",
    ],
    gets: [
      "nie (?:jest|są|będzie|będą|zosta\\p{L}+) ..2 (?:wysyłan|wysłan|przesyłan|przesłan|przekazywan|przekazan|udostępnian)\\p{L}+ (?:(?:do|na) )?(?:nas|nam|mnie|dewelope\\p{L}+|twórc\\p{L}+|nikogo|nikomu|osób trzecich|osobom trzecim|(?:żaden )?serwer\\p{L}*)",
      "nikt (?:inny|poza tobą|oprócz ciebie) nie (?:może|zobaczy|przeczyta|odczyta|otworzy)",
      "nikt nie (?:może|zobaczy|przeczyta|odczyta) (?:ich|go|jej|<your>)",
      "nikt (?:inny|poza tobą|oprócz ciebie) (?:ich |go |jej |tego )?nie (?:widzi|ma)",
      "nie (?:dostaje|dostają|otrzymuje|otrzymują|dostajemy|otrzymujemy|widzimy|czytamy) (?:<your>|nagrań|notatek|wpisów|zdjęć|danych|tekstów)",
      "nie (?:trafia|trafiają) (?:na|do) (?:nas|nasz\\p{L}* serwer\\p{L}*|żad\\p{L}+ serwer\\p{L}*)",
    ],
    report: [
      "<report> ..3 nigdy nie <contains>",
      "<crash> ..3 nie <contains>",
      "<report> ..3 nie <contains> ..1 (?:<your>|ciebie|cię)",
      "w (?:raporcie|raportach) ..3 nie ma (?!jeszcze|nic|żadn)\\p{L}+",
      "żad\\p{L}+ raport\\p{L}* ..3 nie <contains>",
      "żad\\p{L}+ z nich nie <contains>",
      "nie (?:trafia|trafiają|ma|pojawia|pojawiają) ..3 (?:do|w) <crash>",
      "<crash> bez (?:twoich|twojego|twojej)",
    ],
  },
  holds: {
    stays: "Aplikacja przechowuje twoje notatki na tym iPhonie i żadnej nie wysyła.",
    leaves: "Aplikacja nigdzie nie wysyła twoich notatek.",
    gets: "Aplikacja nikomu nie wysyła twoich notatek.",
    report: "Aplikacja nie dodaje notatek do raportu o błędzie.",
  },
};
