import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const fr: Phrasebook = {
  parts: {
    device:
      "(?:(?:cet|ce|cette|ton|ta|votre|vos|tes|mon|ma|le|son|sa|leur) |l')?(?:propre )?(?:iphone|ipad|téléphone|appareil(?!s? photo)|smartphone|mobile)s?",
    on: "(?:sur|dans)",
    // "Il reste de la place" counts what is left, not what stays.
    stays:
      "(?:reste|restent|restera|resteront|demeure|demeurent|demeurera|demeureront)(?! (?:(?:plus|encore|pas|que|guère) )*(?:d'|(?:de|du|des|un|une|peu|assez|beaucoup|quelques|(?!100\\s*%)\\d+)(?!\\p{L})))",
    stored:
      "(?:stock|enregistr|conserv|sauvegard|gard|trait|héberg)\\p{L}+|vit|vivent|(?:est|sont)(?!(?: \\S+){0,2} (?:disponible|possible|proposée?|valable|présente?|compatible|accessible|utilisable|offerte?)s?(?!\\p{L}))(?!(?: \\S+){0,3} (?:sur|dans) (?:iphone|ipad))|se trouvent?",
    only: "(?:uniquement|seulement|exclusivement)",
    sent: "(?:envoyée?s?|transmise?s?|partagée?s?|communiquée?s?|transférée?s?|téléversée?s?|téléchargée?s?)",
    them: "(?:nous|moi|personne|quiconque|des tiers|un tiers|(?:nos|des|un|aucun) serveurs?|(?:le|les|un) développeurs?|qui que ce soit|(?:un quelconque|quelque) serveur)",
    read: "(?:lire|voir|ouvrir|écouter|consulter)",
    your: "(?:vos|votre|tes|ton|ta)",
    report:
      "(?:rapports?(?: (?:d'erreurs?|de plantage|de crash|de bogue|d'incident|de diagnostic))?|statistiques|compteurs|journaux|analyses)",
    crash:
      "(?:rapports? (?:d'erreurs?|de plantage|de crash|de bogue|d'incident|de diagnostic)|statistiques (?:anonymes|d'utilisation|d'usage))",
    contains:
      "(?:contient|contiennent|contiendra|contiendront|comporte|comportent|inclut|incluent|nomme|nomment|identifie|identifient|cite|citent|dit|disent|révèle|révèlent|mentionne|mentionnent)",
  },
  phrases: {
    stays: [
      "<stays> ..5 <on> <device>",
      "<device> ..12 y (?:reste|restent|demeure|demeurent)",
      "(?:<stored>) ..3 (?:<only>|que) <on> <device>",
      "(?:<stored>) ..3 <on> <device> <only>",
      "<only> (?:stock|enregistr|conserv|sauvegard|gard|trait|héberg)\\p{L}+ ..2 <on> <device>",
      "tout (?:se passe|se fait|se déroule|reste|fonctionne|est traité|est calculé) ..1 <on> <device>",
    ],
    leaves: [
      "(?:ne (?:quitte|quittent|quittera|quitteront) (?:jamais|pas)|ne (?:sort|sortent|sortira|sortiront) (?:jamais|pas) de) <device>",
      "ne (?:peut|peuvent|pourra|pourront) (?:jamais|pas) (?:quitter|sortir de) <device>",
      "(?:rien|aucune?) ..6 ne (?:quitte|quittent|sort de|sortent de) <device>",
      "sans (?:jamais )?(?:quitter|sortir de) <device>",
      "ne (?:quitte|quittent|sort de|sortent de) <device> (?:que|à aucun moment)",
      "jamais ..5 ne (?:quitte|quittent|quittera|quitteront|sort de|sortent de) <device>",
      "(?:quitte|quittent|sort de|sortent de) <device> <only>",
    ],
    gets: [
      "(?<!(?:vous n'avez|tu n'as) (?:encore )?)(?:jamais|pas(?! pu(?!\\p{L}))|rien|aucune?) ..4 <sent> (?:à|vers|avec|sur) <them>",
      "(?:jamais|pas|rien|aucune?) ..4 <sent> aux (?:tiers|développeurs)",
      "ne (?:nous|me) (?:sont|est|seront|sera|parviennent|parvient) (?:jamais|pas)",
      "(?:personne|nul) (?:(?:(?:(?:d')?autre )?(?:que|à part|sauf|hormis) (?:vous|toi)|d'autre|pas même nous) )?ne (?:peut|pourra) (?:(?:les|la|le) <read>|<read> <your>|<read> ce que (?:vous|tu)|accéder à <your>)",
      "(?:seule? (?:vous|toi)|(?:vous|toi) seule?) (?:pouvez|peux|peut) (?:(?:les|la|le) <read>|(?:<read>|accéder à) ..1 <your>)",
      "(?:personne|nul) (?:(?:(?:d')?autre )?(?:que|à part|sauf|hormis) (?:vous|toi) |d'autre )?(?:n'a (?:jamais )?accès à <your>|n'y a (?:jamais )?accès)",
      "(?:seule? (?:vous|toi)|(?:vous|toi) seule?) (?:y (?:avez|as|a) accès|(?:avez|as|a) accès à <your>)",
      "(?:vous êtes|tu es) (?:le|la|les) seule?s? à (?:pouvoir )?(?:(?:les|la|le) <read>|(?:<read>|accéder à|avoir accès à) <your>)",
      "nous ne pouvons (?:jamais|pas) (?:(?:lire|voir|consulter|écouter) (?:vos|tes)|accéder à (?:vos|tes))",
      "même nous ne (?:pouvons|pourrons) (?:jamais|pas) (?:les|la|le) <read>",
      "(?:ne |n')(?:reçoit|obtient|recevra|obtiendra) (?:jamais|aucune?(?: de| d'entre)?) <your>",
      "(?:nous|le développeur|les développeurs) (?:ne |n')(?:recevons|voyons|lisons|obtenons|reçoit|voit|lit|obtient|reçoivent|voient|lisent|obtiennent) (?:jamais|pas|aucune?(?: de| d'entre)?) <your>",
      "(?:nous n'avons|le développeur n'a|les développeurs n'ont) (?:jamais|pas|aucun) accès à <your>",
      "aucun (?:d'eux|d'entre eux|de ces services|de ces prestataires) ne (?:(?:les|la|le) )?(?:reçoit|voit|obtient)",
    ],
    report: [
      "<report> ..3 (?:ne (?:(?:vous|te) )?|n')<contains> jamais",
      "<report> ..3 ne (?:vous|te) <contains> pas",
      "<report> ..3 (?:ne |n')<contains> (?:pas|aucune?|ni|rien) ..2 (?:<your>|vous)",
      "aucune? ..2 <report> ..3 <contains>",
      "ni ..2 <report> ..6 <contains>",
      "<crash> (?:ne |n')<contains> (?:rien|aucune?|ni)",
      "<crash> sans (?:aucune? de )?<your>",
      "(?:n'est|ne sont|n'apparaît|n'apparaissent|ne figure|ne figurent|ne finit|ne finissent|ne se retrouvent?|ne va|ne vont) (?:jamais|pas) ..3 dans ..1 <crash>",
      "(?:rien|aucune?) ..6 (?:n'est|n'apparaît|ne figure|ne finit|ne se retrouve|ne va) ..1 dans ..1 <crash>",
      "(?:reste|restent) (?:en dehors|hors) ..2 rapports?",
    ],
  },
  holds: {
    stays: "L'app conserve vos notes sur cet iPhone et n'en envoie aucune.",
    leaves: "L'app n'envoie vos notes nulle part.",
    gets: "L'app n'envoie vos notes à personne.",
    report: "L'app n'ajoute aucune note à un rapport d'erreur.",
  },
};
