import { describe, expect, test } from "vite-plus/test";

import { privacyPromises, type Language } from "./phrases.ts";

const claims = (text: string, language?: Language): string[] =>
  privacyPromises(text, language).map(({ claim }) => claim);

describe("a promise no app can hold", () => {
  test.each<[Language, string, string]>([
    ["en", "stays", "Your recipes stay on this iPhone."],
    ["en", "stays", "Your recipes stay private, on your own phone."],
    ["en", "stays", "Recipes are saved only on your device."],
    ["en", "stays", "Everything happens on the iPhone"],
    ["en", "stays", "Prices are worked out on your iPhone, and what you write stays on it."],
    ["en", "stays", "Your recipes are stored on your iPhone only."],
    ["en", "gets", "Your recipes aren't sent to us."],
    ["en", "gets", "Nothing is sent to our servers."],
    ["en", "gets", "Only you can read your recipes."],
    ["de", "stays", "Ihre Rezepte bleiben auf Ihrem iPhone."],
    ["de", "stays", "Rezepte bleiben immer sicher und privat auf deinem iPhone."],
    ["de", "gets", "Wir können deine Rezepte nicht lesen."],
    ["pl", "stays", "Przepisy zostają na Twoim iPhone."],
    ["pl", "gets", "Przepisy nie trafiają na nasze serwery."],
    ["pl", "gets", "Nie widzimy twoich przepisów."],
    ["en", "leaves", "Your recipes never leave your iPhone."],
    ["en", "leaves", "Your recipes don’t leave your phone."],
    ["en", "leaves", "Nothing you write leaves this device."],
    ["en", "leaves", "A recipe leaves your phone only when you share it."],
    ["en", "gets", "Recipes are never sent to us."],
    ["en", "gets", "Nobody else can read them."],
    ["en", "gets", "The app never gets your recipes"],
    ["en", "report", "No error report holds your recipes."],
    ["en", "report", "Anonymous counts never name you."],
    ["en", "report", "Neither a report nor a purchase holds your recipes."],
    ["en", "report", "The app sends crash reports without your recipes."],
    ["de", "stays", "Deine Rezepte bleiben auf diesem iPhone."],
    ["de", "stays", "Gut zu wissen, dass deine Rezepte auf deinem Gerät bleiben."],
    ["de", "stays", "Alles passiert auf dem iPhone"],
    ["de", "leaves", "Deine Rezepte verlassen dieses iPhone nie."],
    ["de", "leaves", "Ein Rezept verlässt nie dein Telefon."],
    ["de", "gets", "Rezepte werden nie an uns gesendet."],
    ["de", "gets", "Niemand sonst kann deine Rezepte lesen."],
    ["de", "report", "Kein Fehlerbericht enthält deine Rezepte."],
    ["de", "report", "Anonyme Zahlen nennen nie deinen Namen."],
    ["pl", "stays", "Twoje przepisy zostają na tym iPhonie."],
    ["pl", "stays", "Przepisy pozostaną na telefonie."],
    ["pl", "stays", "Wszystko dzieje się na iPhonie"],
    ["pl", "leaves", "Przepisy nigdy nie opuszczają tego iPhone’a."],
    ["pl", "leaves", "Przepisy nie wychodzą poza telefon."],
    ["pl", "gets", "Przepisy nigdy nie są wysyłane do nas."],
    ["pl", "gets", "Nikt inny nie może ich przeczytać."],
    ["pl", "report", "Żaden raport nie zawiera twoich przepisów."],
    ["pl", "report", "Anonimowe statystyki nigdy nie wskazują ciebie."],
  ])("%s, %s: %s", (language, claim, text) => {
    expect(claims(text, language)).toEqual([claim]);
  });

  test("is found through soft hyphens, tags and capitals", () => {
    expect(claims("Deine Re\u00ADzepte blei\u00ADben auf die\u00ADsem iPhone.", "de")).toEqual([
      "stays",
    ]);
    expect(claims("YOUR RECIPES STAY ON <b>YOUR IPHONE</b>", "en")).toEqual(["stays"]);
  });

  test("is found in every language when none is named", () => {
    const text = "Recipes stay on this iPhone. Rezepte bleiben auf diesem iPhone.";
    expect(privacyPromises(text).map(({ language }) => language)).toEqual(["en", "de"]);
  });

  test("is one sentence, with a wording that holds in its language", () => {
    expect(privacyPromises("No account.\nRecipes stay on this iPhone. Add one.", "en")).toEqual([
      {
        sentence: "Recipes stay on this iPhone.",
        claim: "stays",
        language: "en",
        holds: "The app keeps your notes on this iPhone and sends none of them.",
      },
    ]);
  });
});

describe("a text that holds", () => {
  test.each<[Language, string]>([
    ["en", "The app keeps your recipes on this iPhone and sends none of them."],
    ["en", "The app puts none of your recipes in an error report."],
    ["en", "The screen stays on while you cook."],
    ["en", "Your data is still on your iPhone."],
    ["en", "Never leave your iPhone next to the stove."],
    ["en", "No reports have been made yet."],
    ["en", "The report has no entries yet."],
    ["en", "Please don't leave your phone unlocked."],
    ["en", "No one can open the door for you."],
    ["en", "The timer stays on your phone's Lock Screen."],
    ["de", "Der Bericht enthält keine Einträge."],
    ["de", "Die Statistik zeigt noch nichts an."],
    ["de", "Niemand kann die Zukunft sehen."],
    ["pl", "Statystyki nie mają jeszcze danych."],
    ["pl", "Raport nie zawiera wpisów."],
    ["pl", "Aplikacja nie dostaje pozwolenia na aparat."],
    ["de", "Wenn du die App verlässt, läuft der Timer weiter."],
    ["de", "Deine Daten sind noch auf deinem iPhone."],
    ["de", "Die App fügt den Berichten keine Rezepte hinzu."],
    ["pl", "Na telefonie zostało miejsce na 3 zdjęcia."],
    ["pl", "Przepis zostanie zapisany na tym iPhonie."],
    ["pl", "Aplikacja nie dodaje przepisów do raportu o błędzie."],
  ])("%s: %s", (language, text) => {
    expect(claims(text, language)).toEqual([]);
  });

  test("is what each find proposes", () => {
    const finds = [
      "Recipes stay on this iPhone. Recipes never leave this iPhone. Recipes are never sent to us. No report holds recipes.",
      "Rezepte bleiben auf diesem iPhone. Rezepte verlassen dieses iPhone nie. Rezepte werden nie an uns gesendet. Kein Fehlerbericht enthält Rezepte.",
      "Przepisy zostają na tym iPhonie. Przepisy nie opuszczają telefonu. Przepisy nie są wysyłane do nas. Żaden raport nie zawiera przepisów.",
    ].flatMap((text) => privacyPromises(text));
    expect(new Set(finds.map(({ holds }) => holds)).size).toBe(12);
    expect(finds.flatMap(({ holds }) => privacyPromises(holds))).toEqual([]);
  });
});

describe("a maker that gets no payment details", () => {
  test.each<[Language, string]>([
    ["en", "We do not receive your payment details."],
    ["en", "Apple handles the payment, and we never receive your payment details."],
    ["en", "We never see your card details, since Apple handles the payment."],
    ["en", "We don't store your payment or billing information."],
    ["en", "We can never see or store your credit card number."],
    ["en", "The developer never receives your payment details."],
    ["en", "We never have access to your bank details; Apple handles the payment."],
    ["de", "Wir erhalten deine Zahlungsdaten nicht."],
    ["de", "Apple wickelt die Zahlung ab, und wir erhalten nie deine Zahlungsdaten."],
    ["de", "Wir sehen und speichern keine Kreditkartendaten."],
    ["de", "Wir bekommen Ihre Kartendaten nie, denn Apple wickelt die Zahlung ab."],
    ["de", "Wir erhalten weder deine Zahlungsdaten noch deine Kartennummer."],
    ["de", "Der Entwickler erhält deine Zahlungsdaten nie."],
    ["pl", "Nie dostajemy Twoich danych płatniczych."],
    ["pl", "Płatność obsługuje Apple, a my nigdy nie dostajemy Twoich danych płatniczych."],
    ["pl", "Nie widzimy ani nie przechowujemy danych Twojej karty płatniczej."],
    ["pl", "Nie otrzymujemy numeru karty, bo płatność obsługuje Apple."],
    ["pl", "Deweloper nie dostaje Twoich danych płatniczych."],
  ])("%s passes: %s", (language, text) => {
    expect(claims(text, language)).toEqual([]);
    expect(claims(text)).toEqual([]);
  });

  test.each<[Language, string]>([
    ["en", "We do not receive your notes."],
    ["en", "We do not receive your payment details or your notes."],
    ["en", "We do not receive your notes or your payment details."],
    ["en", "We never receive your payment details, notes or photos."],
    ["en", "We never receive your payment details, as well as your notes."],
    ["en", "We never receive your payment details, and we never receive your notes."],
    ["en", "We never receive your payment details, since your notes stay on your iPhone."],
    ["en", "We never receive your purchased recipes."],
    ["de", "Wir erhalten deine Notizen nie."],
    ["de", "Wir erhalten nie deine Zahlungsdaten oder Notizen."],
    ["de", "Wir erhalten nie deine Zahlungsdaten und deine Notizen."],
    ["de", "Wir erhalten nie deine Zahlungsdaten, und wir erhalten nie deine Notizen."],
    ["en", "We never receive your payment details; the same goes for your notes."],
    ["en", "We never receive your payment details; your notes neither."],
    ["en", "We never receive your payment details, so the same is true of your notes."],
    ["en", "As with your notes, we never receive your payment details."],
    ["en", "Your notes are safe too: we never receive your payment details."],
    ["de", "Wir erhalten nie deine Zahlungsdaten; deine Notizen auch nicht."],
    ["de", "Wir erhalten nie deine Zahlungsdaten, denn das gilt auch für Notizen."],
    ["de", "Genau wie deine Notizen: Wir erhalten nie deine Zahlungsdaten."],
    ["pl", "Nie dostajemy danych płatniczych; notatek też nie."],
    ["pl", "Tak samo jak notatek, nie dostajemy danych płatniczych."],
    ["pl", "Reklamodawca nie dostaje Twoich danych płatniczych."],
    ["pl", "Nasz dostawca analityki nie otrzymuje danych płatniczych."],
    ["pl", "Nie dostajemy Twoich notatek."],
    ["pl", "Nie dostajemy Twoich danych płatniczych ani notatek."],
    ["pl", "Nie dostajemy danych płatniczych, notatek ani zdjęć."],
    ["pl", "Nie dostajemy danych płatniczych i nie dostajemy notatek."],
  ])("%s fails: %s", (language, text) => {
    expect(claims(text, language)).not.toEqual([]);
  });
});
