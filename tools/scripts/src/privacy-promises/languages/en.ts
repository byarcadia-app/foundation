import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const en: Phrasebook = {
  parts: {
    device:
      "(?:this|your|the|that|their|the (?:user|person)'s) (?:own )?(?:iphone|ipad|phone|device)s?(?!'s)",
    report: "(?:reports?|counts|counters|statistics|analytics|crash logs?)",
    crash:
      "(?:(?:crash|error|bug|diagnostic)(?: (?:and|or) \\p{L}+)? reports?|(?:usage|anonymous) \\p{L}+)",
    contains:
      "(?:holds?|contains?|includes?|carry|carries|names?|identify|identifies|quotes?|says?|reveals?|mentions?)",
  },
  phrases: {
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
  holds: {
    stays: "The app keeps your notes on this iPhone and sends none of them.",
    leaves: "The app sends your notes nowhere.",
    gets: "The app sends your notes to no one.",
    report: "The app adds no notes to an error report.",
  },
};
