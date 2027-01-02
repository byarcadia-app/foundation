import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const de: Phrasebook = {
  parts: {
    device:
      "(?:diese[mnrs]?|(?:dein|ihr)(?:e[mnrs]?)?|de[mnrs]|das) (?:eigene[mnrs]? )?(?:iphones?|ipads?|telefons?|handys?|smartphones?|geräte?s?)",
    not: "(?:nie|niemals|nicht|nichts|kein(?:e[mnrs]?)?|weder)",
    report: "(?:\\p{L}*berichte?n?|nutzungsdaten|nutzungszahlen|zahlen|zähler|statistik(?:en)?)",
    crash: "(?:(?:absturz|fehler)(?:- und \\p{L}+|\\p{L}*berichte?n?)|nutzungs\\p{L}+)",
    contains: "(?:enthält|enthalten|nennt|nennen|verrät|verraten|zeigt|zeigen)",
    read: "(?:lesen|mitlesen|sehen|einsehen|öffnen|hören|abrufen)",
  },
  phrases: {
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
  holds: {
    stays: "Die App speichert deine Notizen auf diesem iPhone und sendet keine davon.",
    leaves: "Die App sendet deine Notizen nirgendwohin.",
    gets: "Die App sendet deine Notizen an niemanden.",
    report: "Die App fügt einem Fehlerbericht keine Notizen hinzu.",
  },
};
