import type { Phrasebook } from "#src/privacy-promises/phrases.ts";

export const es: Phrasebook = {
  parts: {
    device:
      "(?:(?:este|esta|ese|tu|su|el|mi) )?(?:propio )?(?:iphone|ipad|teléfono|móvil|celular|dispositivo)(?:s|es)?",
    // A bare "queda espacio en tu iPhone" counts what is left, so "queda" needs "se" or "en" at once.
    stays:
      "(?:se (?:queda|quedan|quedará|quedarán)|permanece|permanecen|permanecerá|permanecerán|(?:queda|quedan)(?= (?:siempre )?en ))",
    stored:
      "(?:guarda|guardan|almacena|almacenan|conserva|conservan|procesa|procesan|queda|quedan|vive|viven|guardad[oa]s?|almacenad[oa]s?|conservad[oa]s?|procesad[oa]s?)",
    only: "(?:solo|sólo|solamente|únicamente|exclusivamente)",
    leave:
      "(?:sale del?|salen del?|saldrá del?|saldrán del?|abandona|abandonan|abandonará|abandonarán)",
    never: "(?:nunca|jamás)",
    // Only the passive: "la app no envía" says what the app itself does.
    sent: "(?<!(?:has|habéis) )(?:se (?:envía|envían|sube|suben|comparte|comparten|transmite|transmiten)|enviad[oa]s?|subid[oa]s?|compartid[oa]s?|transmitid[oa]s?|cedid[oa]s?)",
    them: "(?:nosotros|mí|nadie|terceros|(?:nuestros|los|ningún|un) servidor(?:es)?|(?:el|los) desarrollador(?:es)?)",
    read: "(?:leer|ver|abrir|escuchar|consultar)",
    readThem: "(?:leer|ver|abrir|escuchar|consultar)(?:los|las|lo|la)",
    your: "(?:tus|tu|sus|su)",
    report:
      "(?:(?:informes?|reportes?)(?: de (?:errores|error|fallos|fallo|bloqueos?|diagnóstico))?|estadísticas|contadores|registros|analíticas)",
    crash:
      "(?:(?:informes?|reportes?) de (?:errores|error|fallos|fallo|bloqueos?|cierres inesperados|diagnóstico)|estadísticas (?:anónimas|de uso))",
    contains:
      "(?:contiene|contienen|contendrá|contendrán|incluye|incluyen|incluirá|incluirán|nombra|nombran|identifica|identifican|cita|citan|dice|dicen|revela|revelan|menciona|mencionan|lleva|llevan)",
  },
  phrases: {
    stays: [
      "<stays>(?! (?:encendid|apagad|abiert|iniciad|conectad|activ|visible)\\p{L}*) ..5 en <device>",
      "<device> ..12 <stays> (?:en él|ahí|allí)",
      "<stored> ..3 <only> en <device>",
      "(?:está|están) <only> en (?!iphone|ipad)<device>",
      "<stored> ..3 en <device> y (?:en )?(?:ningún|ninguna) (?:otro sitio|otro lugar|otra parte)",
      "<stored> ..3 en <device> <only>",
      "<only> se (?:guarda|guardan|almacena|almacenan|conserva|conservan|procesa|procesan) en <device>",
      "todo (?:ocurre|pasa|sucede|funciona|se procesa|se calcula|se queda|se hace) ..1 en <device>",
    ],
    leaves: [
      "(?:no|<never>) (?:<never> )?<leave> <device>",
      "(?:no|<never>) (?:sale|salen|saldrá|saldrán) <never> del? <device>",
      "(?:nada|ningún|ninguna|ninguno) ..6 <leave> <device>",
      "sin (?:salir del?|abandonar) <device>",
      "<only> <leave> <device>",
      "<leave> <device> <only>",
    ],
    gets: [
      "(?:no|<never>|nada|ningún|ninguna) ..4 <sent> ..1 (?:a|con|en) <them>",
      "(?:nada|ningún|ninguna) ..4 (?:llega|llegan) a (?:nosotros|nuestros servidores)",
      "(?:no|<never>|nada|ningún|ninguna) ..4 se (?:envía|envían|sube|suben|transmite|transmiten) fuera del? <device>",
      "(?:no|<never>) (?:se )?nos (?:llega|llegan|envía|envían)",
      "(?:no|<never>) (?:llega|llegan) a (?:nosotros|(?:nuestros|ningún) servidor(?:es)?)",
      "nadie (?:(?:más que tú|más|salvo tú|excepto tú|salvo usted|excepto usted|ni siquiera nosotros) )?(?:puede|podrá) (?:<readThem>|(?:<read>|acceder a) (?:<your>|lo que))",
      "nadie (?:más )?(?:los|las|lo|la) (?:puede|podrá) <read>",
      "nadie (?:(?:más que tú|más|salvo tú|excepto tú) )?(?:tiene|tendrá) acceso a (?:<your>|lo que)",
      "<only> tú (?:ves|lees) <your>",
      "<only> (?:(?:los|las|lo|la) (?:ves|lees) tú|(?:los|las|lo|la) (?:puedes|podrás) <read> tú)",
      "<only> usted (?:puede|podrá) (?:<readThem>|(?:<read>|acceder a) ..1 <your>)",
      "ni (?:siquiera )?nosotros (?:podemos|podríamos) (?:<readThem>|(?:<read>|acceder a) (?:<your>|lo que))",
      "(?:no|<never>) (?:podemos|podremos) (?:<never> )?(?:ver|leer|escuchar|acceder a) (?:tus|sus|lo que)",
      "<only> tú (?:puedes|podrás) (?:<readThem>|(?:<read>|acceder a) ..1 <your>)",
      "<never> (?:recibe|obtiene) (?:ninguno de |ninguna de )?<your>",
      "no (?:recibe|obtiene) (?:ninguno de |ninguna de )<your>",
      "(?:no|<never>) (?:recibimos|vemos|leemos|obtenemos) (?:<never> )?(?:(?:(?:ninguno|ninguna) de )?<your>(?! (?:mensajes?|solicitud|pago|correo|respuesta|formulario|pedido|conexión)(?!\\p{L}))|(?:nada de )?lo que)",
      "(?:el desarrollador|la desarrolladora) (?:no|<never>) (?:recibe|ve|lee|obtiene) <your>",
      "(?:no|<never>) (?:tenemos|tiene) (?:ningún )?acceso a <your>",
      "ningun[oa] de (?:ellos|ellas|estos servicios|esos servicios) (?:(?:los|las|lo|la) )?(?:recibe|ve|obtiene)",
    ],
    report: [
      "<report> ..3 <never> (?:te )?<contains>",
      "<report> ..3 no te <contains>",
      "<report> ..3 no <contains> ..2 (?:<your>|nada de lo que)",
      "(?:ningún|ninguna) ..2 <report> ..3 <contains>",
      "ni ..2 <report> ..6 <contains>",
      "<crash> no <contains> (?:nada|ningún|ninguna|ni)",
      "<crash> sin (?:(?:ninguno|ninguna) de )?<your>",
      "<report> ..4 no <contains> (?:datos personales|información personal)",
      "<crash> sin (?:datos personales|información personal)",
      "(?:no|<never>) (?:aparece|aparecen|figura|figuran|acaba|acaban|termina|terminan|entra|entran|va|van|está|están|se incluye|se incluyen|se añade|se añaden) ..3 (?:en|a) ..1 <crash>",
      "(?:nada|ningún|ninguna) ..6 (?:aparece|figura|acaba|termina|entra|va|está) ..1 (?:en|a) ..1 <crash>",
      "(?:queda|quedan) fuera de ..2 (?:informes?|reportes?)",
    ],
  },
  holds: {
    stays: "La app guarda tus notas en este iPhone y no envía ninguna.",
    leaves: "La app no envía tus notas a ninguna parte.",
    gets: "La app no envía tus notas a nadie.",
    report: "La app no añade tus notas a ningún informe de errores.",
  },
};
