import { describe, expect, test } from "vite-plus/test";

import { cleanText, copyrightHolder } from "./text.ts";

describe("copyrightHolder", () => {
  test("reads the holder from the copyright line", () => {
    expect(
      copyrightHolder("Copyright (c) 2015-present, Facebook, Inc.\nAll rights reserved."),
    ).toBe("2015-present, Facebook, Inc.");
    expect(copyrightHolder("Copyright © 1991-2026 Unicode, Inc.")).toBe("1991-2026 Unicode, Inc.");
  });

  test("skips a template line and a list item marked (c)", () => {
    const apache =
      "(c) You must retain the notices.\n\n   Copyright {yyyy} {name of copyright owner}";
    expect(copyrightHolder(apache)).toBeNull();
  });

  test("drops brackets and a mail address from the holder", () => {
    expect(copyrightHolder("Copyright (c) [2015-2016] [Horcrux]")).toBe("2015-2016 Horcrux");
    expect(copyrightHolder("Copyright 2010 James Halliday (mail@substack.net)")).toBe(
      "2010 James Halliday",
    );
    expect(copyrightHolder("Copyright (c) 2012-2024 Faisal Salman <<f@example.com>>")).toBe(
      "2012-2024 Faisal Salman",
    );
    expect(copyrightHolder("Copyright 2012-2018 (c) Mihai Bazon")).toBe("2012-2018 Mihai Bazon");
    expect(copyrightHolder("Copyright (c) 2014 Jonathan Ong me@jongleberry.com")).toBe(
      "2014 Jonathan Ong",
    );
  });
});

describe("cleanText", () => {
  test("gives a text Unix line ends, no BOM and no surrounding blank lines", () => {
    expect(cleanText("﻿\r\nMIT\r\n\r\nText\r\n\n")).toBe("MIT\n\nText");
  });
});
