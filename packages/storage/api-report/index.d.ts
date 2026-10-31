import * as z from "zod/v4/core";
import { MMKV } from "react-native-mmkv";
//#region src/create-storage.d.ts
/** The calls the Package makes on the app's MMKV instance. */
type StorageInstance = Pick<MMKV, "addOnValueChangedListener" | "getString" | "remove" | "set">;
/** One stored value: the MMKV key it lives under, the schema it is parsed with, and its default. */
type StorageEntry<Schema extends z.$ZodType> = {
  key: string;
  schema: Schema;
  default: NoInfer<z.output<Schema>>;
};
/** The schema of each entry, by the name the app reads and writes it under. */
type SchemaMap = Record<string, z.$ZodType>;
/** What a write takes: the schema's input, which JSON can hold, so `undefined` is left out. */
type Written<Schema extends z.$ZodType> = Exclude<z.input<Schema>, undefined>;
type Storage<Schemas extends SchemaMap> = {
  getStored: <Name extends keyof Schemas>(name: Name) => z.output<Schemas[Name]>;
  setStored: <Name extends keyof Schemas>(name: Name, value: Written<Schemas[Name]>) => void;
  removeStored: (name: keyof Schemas) => void;
  useStored: <Name extends keyof Schemas>(name: Name) => [value: z.output<Schemas[Name]>, setValue: (value: Written<Schemas[Name]>) => void];
};
/** Reads and writes the app's own MMKV instance through its registry; it never creates one. */
export declare function createStorage<Schemas extends SchemaMap>(instance: StorageInstance, entries: { [Name in keyof Schemas]: StorageEntry<Schemas[Name]>; }): Storage<Schemas>;
//#endregion
export type { Storage, StorageEntry, StorageInstance };