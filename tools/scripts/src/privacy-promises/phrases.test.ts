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
