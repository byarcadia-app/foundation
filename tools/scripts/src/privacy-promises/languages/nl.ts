import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const nl: Phrasebook = {
  parts: {
    device:
      "(?:(?:deze|dit|je|jouw|uw|de|het|zijn|haar|hun) )?(?:eigen )?(?:iphones?|ipads?|telefoons?|smartphones?|toestel(?:len)?|apparaat|apparaten|mobiel(?:tje)?s?)",
    // "Er blijft ruimte op je iPhone" counts what is left, not what stays.
    stays:
      "(?<!er )(?:blijft|blijven)(?! (?:er )?(?:(?:genoeg|nog|veel|weinig|maar weinig) )?(?:ruimte|plek|plaats))(?! (?:er )?(?:nog )?(?:(?:maar|slechts|ongeveer|zo'n) )?(?!100\\s*%)\\d)",
    only: "(?:alleen|alléén|uitsluitend|enkel)(?: maar)?(?: lokaal)?",
    not: "(?:nooit|niet|niets|niks|geen|noch)",
    sent: "(?:verzonden|verstuurd|gestuurd|gedeeld|doorgegeven|geüpload|overgedragen)",
    them: "(?:ons|mij|derden|(?:derde|externe) partijen|anderen|niemand|(?:een|onze|de) servers?|servers?|(?:de )?ontwikkelaars?)",
    read: "(?:lezen|meelezen|zien|inzien|openen|horen|bekijken|beluisteren)",
    data: "(?:\\p{L}*gegevens|data|informatie|notities|foto's|berichten|bestanden|dagboek)",
    your: "(?:je|jouw|uw)",
    report:
      "(?:\\p{L}*rapport(?:en)?|\\p{L}*verslag(?:en)?|statistieken|tellers|tellingen|cijfers|gebruiksgegevens|logboeken|(?:crash-?)?logs)",
    crash:
      "(?:crash-?(?:logs?|reports?)|diagnostische (?:gegevens|rapporten)|(?:crash|fout)(?:- en \\p{L}+|\\p{L}*(?:rapport|verslag|melding)(?:en)?)|gebruiks(?:statistieken|gegevens)|anonieme \\p{L}+)",
    contains:
      "(?:bevat|bevatten|noemt|noemen|vermeldt|vermelden|toont|tonen|verraadt|verraden|identificeert|identificeren)",
  },
  phrases: {
    stays: [
      "<stays> ..5 op <device>",
      "op <device> ..2 <stays>",
      "<device> ..12 <stays> (?:daar|daarop|erop)",
      "<only> op <device> ..2 (?:opgeslagen|bewaard|verwerkt|gehouden)",
      "(?:opgeslagen|bewaard|verwerkt|slaat|slaan|bewaart|bewaren) ..4 <only> op <device>",
      // "Deze optie staat alleen op de iPhone" says where a feature is.
      "(?:staat|staan) ..4 <only> op (?!(?:de )?(?:iphone|ipad))<device>",
      "alles (?:gebeurt|draait|werkt|wordt verwerkt) ..1 op <device>",
    ],
    leaves: [
      "(?:verlaat|verlaten) <device> ..1 <not>",
      "(?:verlaat|verlaten) ..1 <not> ..1 <device>",
      "<not> ..4 (?:verlaat|verlaten) <device>",
      "<not> <device> (?:verlaat|verlaten)",
      "<device> <not> (?:verlaat|verlaten)",
      "zonder <device> (?:ooit )?te verlaten",
      "(?:<data>|niets) (?:hoeft|hoeven) <device> (?:nooit|niet) te verlaten",
      "(?:gaat|gaan) nooit van <device> af",
      "(?:verlaat|verlaten) <device> (?:of (?:<device>|ipad) )<not>",
      "(?:verlaat|verlaten) <device> (?:alleen|pas|enkel|uitsluitend)",
    ],
    gets: [
      "(?<!(?:je hebt|u hebt|u heeft) (?:nog )?)<not> ..3 (?:naar|aan|met|op) <them>(?: (?:of|en|noch) (?:(?:naar|aan|met) )?<them>)? ..1 <sent>",
      "(?:nooit|niets|niks) ..1 (?:komt|komen|belandt|belanden) ..1 (?:bij|op) (?:ons|onze servers?|een server|derden)",
      "(?:komt|komen|belandt|belanden) nooit (?:bij|op) (?:ons|onze servers?|een server|derden)",
      "(?<!(?:je hebt|u hebt|u heeft) (?:nog )?)<not> ..3 <sent> (?:naar|aan|met) <them>",
      "(?:wordt|worden) (?:met|aan|naar) niemand <sent>",
      "niemand (?:(?:anders|behalve jij|buiten jou) )?(?:kan|zal) (?:(?:<your>|wat je) ..3 <read>|(?:ze|het|die) <read>)",
      "niemand (?:anders )?(?:ze|het|die|<your> \\p{L}+) (?:kan|zal) <read>",
      "<your> ..2 kan niemand (?:anders )?<read>",
      "niemand (?:anders )?(?:(?:kan|zal) (?:ooit )?(?:meelezen|meekijken|meeluisteren)|(?:kijkt|leest|luistert) (?:er )?mee)",
      "zonder dat (?:er )?iemand (?:anders )?(?:meekijkt|meeleest|meeluistert)",
      "alleen (?:jij|je|u) (?:kan|kunt) (?:<your>|ze) ..2 <read>",
      "alleen (?:jij|je|u) (?:(?:hebt|heeft) toegang tot|(?:kan|kunt) bij) <your>",
      "(?:wij|we) (?:kunnen|zullen) (?:nooit|niet) bij (?:<your> <data>|wat je)",
      "(?:kunnen|zullen) (?:wij|we) (?:nooit|niet) bij (?:<your> <data>|wat je)",
      "(?:wij|we) (?:kunnen|zullen) <your> ..3 (?:niet|nooit) <read>",
      "(?:wij|we) (?:krijgen|ontvangen|zien|lezen) (?:<your> ..2 <not>(?! graag)|<not> ..2 <your>)",
      "(?:krijgen|ontvangen|zien|lezen) (?:wij|we) (?:<your> ..2 <not>|<not> ..2 <your>)",
      "(?:kunnen|zullen) (?:wij|we) <your> ..3 (?:niet|nooit) <read>",
      "(?:<your> \\p{L}+ (?:krijgen|ontvangen|zien|lezen) (?:wij|we) nooit|<your> <data> (?:krijgen|ontvangen|zien|lezen) (?:wij|we) niet)(?! terug)",
      "(?:krijgt|ontvangt) (?:<your> \\p{L}+ (?:(?:en|of) (?:<your> )?\\p{L}+ )?(?:nooit|niet)|(?:nooit|geen van) <your>)",
      "(?:we hebben|wij hebben|de ontwikkelaar heeft) (?:geen(?: enkele)?|nooit) (?:toegang tot|inzage in) <your>",
      "geen van (?:hen|deze diensten|die diensten) (?:krijgt|ontvangt|ziet)",
    ],
    report: [
      "<crash> <contains> ..3 <not>",
      "<report> <contains> ..3 (?:nooit|noch)",
      "<report> <contains> (?:je|jou|u) (?:niet|nooit)",
      "<report> ..2 <contains> ..2 geen ..1 (?:van )?<your>",
      "geen (?:enkel )?(?:\\p{L}*rapport|\\p{L}*verslag) ..2 <contains>",
      "noch ..2 <report> ..4 <contains>",
      "(?:niets|geen) daarvan <contains> <your>",
      "<crash> zonder <your>",
      "in ..1 <crash> (?:staat|staan|komt|komen|belandt|belanden) ..1 (?:nooit|geen ..1 (?:van )?<your>)",
      "(?:staat|staan|komt|komen|belandt|belanden|eindigt|eindigen) ..3 <not> ..1 in ..1 <crash>",
      "<not> ..4 in ..1 <crash> (?:staat|staan|komt|komen|terecht|belandt|belanden)",
      "(?:blijft|blijven) ..2 buiten ..2 \\p{L}*(?:rapporten|rapport|verslagen|verslag)",
    ],
  },
  holds: {
    stays: "De app bewaart je notities op deze iPhone en verstuurt ze niet.",
    leaves: "De app stuurt je notities nergens heen.",
    gets: "De app stuurt je notities naar niemand.",
    report: "De app voegt geen notities toe aan een foutrapport.",
  },
};
