// The reads of a version's localizations and each one's placements, which `store shots` and
// `store status` share.

import * as z from "zod/mini";

import { type Asc, AscError } from "#src/store/asc.ts";
import { withDefault } from "#src/store/defaults.ts";

import type { Placed } from "./plan.ts";

/** A version's localization: its id and locale. */
export type Localization = { id: string; attributes: { locale: string } };

const localizationsSchema: z.ZodMiniType<{ data: Localization[] }> = z.object({
  data: z.array(z.object({ id: z.string(), attributes: z.object({ locale: z.string() }) })),
});
const linkSchema = z.object({ data: z.nullable(z.object({ type: z.string(), id: z.string() })) });
// A placement names its image or its video; the reply's `included` carries each image's file name.
const placementsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({ placementType: z.string(), placementGroup: z.string() }),
      relationships: z.object({ image: z.optional(linkSchema), video: z.optional(linkSchema) }),
    }),
  ),
  included: withDefault(
    z.array(
      z.object({
        type: z.string(),
        id: z.string(),
        attributes: z.object({ fileName: z.string() }),
      }),
    ),
    [],
  ),
});

/** The localizations of the version `versionId`, each its id and locale. */
export function readLocalizations(asc: Asc, versionId: string): Localization[] {
  return asc.json(
    ["localizations", "list", "--version", versionId, "--paginate"],
    localizationsSchema,
  ).data;
}

/** One locale's placements of an image, in the order each set shows them, by their images' file names. */
export function readPlacements(asc: Asc, localization: string): Placed[] {
  const { data, included } = asc.json(
    [
      "localizations",
      "placements",
      "list",
      "--localization-id",
      localization,
      "--include",
      "image",
      "--sort",
      "placementGroupPosition",
      "--paginate",
    ],
    placementsSchema,
  );
  return data.flatMap(({ id, attributes, relationships }) => {
    // A video placed as a preview is no set's, and the plan leaves its type alone; one placed as a
    // creative asset holds the slot the universal asset takes, so the plan reads it by its id.
    const image = relationships.image?.data ?? null;
    if (image === null) {
      const video = relationships.video?.data ?? null;
      return video === null
        ? []
        : [
            {
              id,
              type: attributes.placementType,
              group: attributes.placementGroup,
              name: `video ${video.id}`,
            },
          ];
    }
    const name = included.find((it) => it.type === image.type && it.id === image.id)?.attributes
      .fileName;
    if (name === undefined) {
      throw new AscError(`asc listed placement ${id} without the image it places`);
    }
    return [{ id, type: attributes.placementType, group: attributes.placementGroup, name }];
  });
}
