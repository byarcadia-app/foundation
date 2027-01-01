// The known wordings of a privacy promise an app cannot hold: it decides only what its own code
// sends, and iOS, an iPhone Backup and the SDKs do the rest. Every check reads them from here.

import { saysNoPaymentDetails } from "./payment.ts";

/** What a promise says: where the data stays, that it never leaves, who gets it, what a report holds. */
export type Claim = "stays" | "leaves" | "gets" | "report";

/** A language the phrases are written in. */
export type Language = "en" | "de" | "pl";

/** The languages the phrases are written in. */
export const LANGUAGES: readonly Language[] = ["en", "de", "pl"];

// In a phrase a space is a space or a comma, ` ..3 ` is up to three words, and `<name>` is a part.
const PARTS: Record<Language, Record<string, string>> = {
  en: {
    device:
      "(?:this|your|the|that|their|the (?:user|person)'s) (?:own )?(?:iphone|ipad|phone|device)s?(?!'s)",
    report: "(?:reports?|counts|counters|statistics|analytics|crash logs?)",
    crash:
      "(?:(?:crash|error|bug|diagnostic)(?: (?:and|or) \\p{L}+)? reports?|(?:usage|anonymous) \\p{L}+)",
    contains:
      "(?:holds?|contains?|includes?|carry|carries|names?|identify|identifies|quotes?|says?|reveals?|mentions?)",
  },
  de: {
    device:
      "(?:diese[mnrs]?|(?:dein|ihr)(?:e[mnrs]?)?|de[mnrs]|das) (?:eigene[mnrs]? )?(?:iphones?|ipads?|telefons?|handys?|smartphones?|geräte?s?)",
    not: "(?:nie|niemals|nicht|nichts|kein(?:e[mnrs]?)?|weder)",
    report: "(?:\\p{L}*berichte?n?|nutzungsdaten|nutzungszahlen|zahlen|zähler|statistik(?:en)?)",
    crash: "(?:(?:absturz|fehler)(?:- und \\p{L}+|\\p{L}*berichte?n?)|nutzungs\\p{L}+)",
    contains: "(?:enthält|enthalten|nennt|nennen|verrät|verraten|zeigt|zeigen)",
    read: "(?:lesen|mitlesen|sehen|einsehen|öffnen|hören|abrufen)",
  },
  pl: {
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
};

const PHRASES: Record<Language, Record<Claim, string[]>> = {
  en: {
    stays: [
      "(?:stay|stays|stayed|staying|remains?) ..3 on <device>",
      "<device> ..12 (?:stays?|remains?) on it",
      "(?:stored|saved|kept|held|processed|keeps?|saves?|stores?|lives?) ..3 (?:only|solely|exclusively) on <device>",
      "(?:stored|saved|kept|held|processed) ..3 on <device> (?:only|alone)",
      "only (?:stored|saved|kept|held|processed|lives?) on <device>",
      "everything (?:happens|runs|works|takes place) on <device>",
    ],
    leaves: [
      // "Never leave your iPhone in the sun" is advice, so a bare "leave" needs a word before it.
      "never (?:ever )?(?:leaves|left) ..1 <device>",
      "(?<=\\p{L}\\s)(?<!(?:please|and|but|or|so|just|then)\\s)(?:never|don't|do not) (?:ever )?leave ..1 <device>",
      "(?:doesn't|does not|won't|will not|can't|cannot|didn't) (?:ever )?leave ..1 <device>",
      "<device> ..12 never leaves? it",
      "(?:nothing|none|no) ..4 (?:leaves?|left) <device>",
      "without (?:ever )?leaving <device>",
      "leaves? <device> only",
      "only leaves? <device>",
    ],
    gets: [
      "(?:never|not|isn't|aren't|nothing(?: \\p{L}+){0,3}) (?:ever )?(?:\\p{L}+ (?:or|and) )?(?:sent|uploaded|shared|transmitted|given|passed on) (?:to|with) (?:us|me|anyone|anybody|the developers?|(?:a |any |our )?(?:third part(?:y|ies)|servers?))",
      "(?:nobody|no one|no-one) (?:else |but you )?(?:can|will|could) (?:ever )?(?:read|see|open|access|hear|view) (?:your|them|it|what you)",
      "only you can (?:read|see|open|access|hear|view) ..1 your",
      "never (?:gets?|receives?) (?:any of )?your",
      "(?:we|developers?) (?:can )?(?:never|cannot|can't|don't|do not) (?:ever )?(?:see|get|receive|read|have access to) ..1 your",
      "none of (?:them|these|those)(?: \\p{L}+)? (?:ever )?(?:receives?|gets?|sees?)",
    ],
    report: [
      "<report> ..2 never <contains>",
      "<report> ..2 (?:doesn't|does not|don't|do not|can't|cannot|won't|will not) (?:ever )?<contains> ..1 (?:you|your)",
      "no ..2 <report> ..2 (?:<contains>|ha(?:s|ve) (?:any of )?your)",
      "neither ..2 <report> ..4 <contains>",
      "none of (?:them|these|those) <contains> (?:any of )?your",
      "<crash> <contains> (?:no|none|nothing|neither)",
      "<crash> without (?:any of )?(?:your|any)",
      "(?:is|are|ends? up|appears?|goes?) (?:never|not) ..3 in(?:to)? ..1 <crash>",
      "(?:never|nothing|none) ..4 (?:is|are|ends? up|appears?|goes?) ..1 in(?:to)? ..1 <crash>",
      "stays? out of ..2 reports?",
    ],
  },
  de: {
    stays: [
      "(?:ver)?bleib(?:t|en) ..5 auf <device>",
      "auf <device> ..2 (?:ver)?bleib(?:t|en)",
      "<device> ..12 bleib(?:t|en) (?:darauf|dort)",
      "(?:nur|ausschließlich|allein) auf <device> ..2 (?:gespeichert|gesichert|verarbeitet|aufbewahrt|abgelegt)",
      "(?:speicher(?:t|n)|sicher(?:t|n)|liegt|liegen) ..4 (?:nur|ausschließlich|allein) auf <device>",
      "alles (?:passiert|geschieht|läuft) ..1 auf <device>",
    ],
    leaves: [
      "(?:verlässt|verlassen) <device> ..1 <not>",
      "(?:verlässt|verlassen) ..1 <not> ..1 <device>",
      "<not> ..4 (?:verlässt|verlassen) <device>",
      "<not> <device> (?:verlässt|verlassen)",
      "ohne (?:jemals )?<device> zu verlassen",
      "(?:verlässt|verlassen) <device> (?:nur|erst)",
    ],
    gets: [
      "(?:nie|niemals|nicht) an (?:uns|mich|dritte|andere|(?:den|die) entwickler(?:in)?|einen server|server) ..1 (?:gesendet|geschickt|übertragen|übermittelt|weitergegeben)",
      "niemand (?:sonst |anderes |anderer |außer dir )?kann (?:dein\\p{L}*|sie|es|ihn|was du) ..3 <read>",
      "dein\\p{L}* ..2 kann (?:sonst )?niemand ..2 <read>",
      "wir können (?:dein|ihr)\\p{L}* ..3 nicht (?:lesen|mitlesen|sehen|einsehen)",
      "(?:bekommt|erhält) (?:weder|nie|niemals|nichts von|keine[nrs]?(?: von)?) dein\\p{L}*",
      "(?:bekommt|erhält) dein\\p{L}* ..2 (?:nie|niemals|nicht)",
      "wir (?:bekommen|erhalten|sehen) ..3 <not>",
      "keiner (?:davon|dieser dienste|der dienste) (?:bekommt|erhält|sieht)",
    ],
    report: [
      "<crash> <contains> ..3 <not>",
      "<report> <contains> ..3 (?:nie|niemals|weder)",
      "kein \\p{L}*bericht ..2 <contains>",
      "weder ..2 <report> ..4 <contains>",
      "(?:nichts|keine[rs]?) davon <contains> dein\\p{L}*",
      "(?:ist|sind) (?:nie|niemals) dabei",
      "<crash> (?:steht|stehen|landet|landen) ..3 <not>",
      "(?:steht|stehen|landet|landen|kommt|kommen) ..3 <not> ..1 in ..1 <crash>",
      "<crash> ohne dein\\p{L}*",
      "bleib(?:t|en) ..2 aus ..2 \\p{L}*berichten? (?:heraus|draußen)",
    ],
  },
  pl: {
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
};

const HOLDS: Record<Language, Record<Claim, string>> = {
  en: {
    stays: "The app keeps your notes on this iPhone and sends none of them.",
    leaves: "The app sends your notes nowhere.",
    gets: "The app sends your notes to no one.",
    report: "The app adds no notes to an error report.",
  },
  de: {
    stays: "Die App speichert deine Notizen auf diesem iPhone und sendet keine davon.",
    leaves: "Die App sendet deine Notizen nirgendwohin.",
    gets: "Die App sendet deine Notizen an niemanden.",
    report: "Die App fügt einem Fehlerbericht keine Notizen hinzu.",
  },
  pl: {
    stays: "Aplikacja przechowuje twoje notatki na tym iPhonie i żadnej nie wysyła.",
    leaves: "Aplikacja nigdzie nie wysyła twoich notatek.",
    gets: "Aplikacja nikomu nie wysyła twoich notatek.",
    report: "Aplikacja nie dodaje notatek do raportu o błędzie.",
  },
};

const SEPARATOR = "[\\s,]+";
const WORD = "[^\\s,.;:!?]+";

function compile(phrase: string, language: Language): RegExp {
  const source = phrase
    .replaceAll(/<(\w+)>/g, (_, name: string) => {
      const part = PARTS[language][name];
      if (part === undefined) {
        throw new Error(`the ${language} phrases have no part <${name}>`);
      }
      return part;
    })
    .replaceAll(/ \.\.(\d+) /g, (_, most: string) => `(?: ${WORD}){0,${most}} `)
    .replaceAll(" ", SEPARATOR);
  return new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, "iu");
}

type Phrase = { language: Language; claim: Claim; pattern: RegExp };

const CLAIMS: readonly Claim[] = ["stays", "leaves", "gets", "report"];

const COMPILED: readonly Phrase[] = LANGUAGES.flatMap((language) =>
  CLAIMS.flatMap((claim) =>
    PHRASES[language][claim].map((phrase) => ({
      language,
      claim,
      pattern: compile(phrase, language),
    })),
  ),
);

/** A sentence that promises what the phone, a report or a vendor does with a person's data. */
export type PrivacyPromise = {
  /** The sentence, without soft hyphens, tags, bullets and markdown marks. */
  sentence: string;
  claim: Claim;
  language: Language;
  /** An example of a wording an app can hold, in the sentence's language. */
  holds: string;
};

/** `text` without soft hyphens, tags, bullets and markdown marks, with straight apostrophes. */
export function plain(text: string): string {
  return text
    .replaceAll("\u00AD", "")
    .replaceAll(/[‘’]/g, "'")
    .replaceAll(/<\/?[a-z][^>]*>/gi, "")
    .replaceAll(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replaceAll(/\*\*|`|^\s*[-*+•]\s/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

/**
 * The privacy promises in `text` that no app can hold, one per sentence. A line break ends a
 * sentence. Without `language`, `text` is held to the phrases of every language.
 */
export function privacyPromises(text: string, language?: Language): PrivacyPromise[] {
  const phrases = COMPILED.filter(
    (phrase) => language === undefined || phrase.language === language,
  );
  return text
    .split("\n")
    .flatMap((line) => plain(line).split(/(?<=[.!?…]["”“»]?) /))
    .flatMap((sentence) => {
      const found = saysNoPaymentDetails(sentence)
        ? undefined
        : phrases.find(({ pattern }) => pattern.test(sentence));
      return found === undefined
        ? []
        : [
            {
              sentence,
              claim: found.claim,
              language: found.language,
              holds: HOLDS[found.language][found.claim],
            },
          ];
    });
}
