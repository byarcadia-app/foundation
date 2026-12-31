import { MMKV } from "react-native-mmkv";
import * as z from "zod/v4/core";
/** The calls the Package makes on the app's MMKV instance. */
type StorageInstance = Pick<MMKV, "addOnValueChangedListener" | "byteSize" | "getAllKeys" | "getString" | "remove" | "set" | "trim">;
/** One stored value: the MMKV key it lives under, the schema it is parsed with, and its default. */
type StorageEntry<Schema extends z.$ZodType> = {
  key: string;
  schema: Schema;
  default: NoInfer<z.output<Schema>>;
};
/** The schema of each entry, by the name the app reads and writes it under. */
type SchemaMap = Record<string, z.$ZodType>;
/** What a write takes: the schema's output, which it encodes to JSON, so `undefined` is left out. */
type Written<Schema extends z.$ZodType> = Exclude<z.output<Schema>, undefined>;
type Storage<Schemas extends SchemaMap> = {
  getStored: <Name extends keyof Schemas>(name: Name) => z.output<Schemas[Name]>;
  setStored: <Name extends keyof Schemas>(name: Name, value: Written<Schemas[Name]>) => void;
  removeStored: (name: keyof Schemas) => void;
  useStored: <Name extends keyof Schemas>(name: Name) => [value: z.output<Schemas[Name]>, setValue: (value: Written<Schemas[Name]>) => void];
  /** The app's one deletion of all data, which the next launch finishes after a quit. */
  createDeletion: (options: DeletionOptions<keyof Schemas>) => Deletion;
};
/** Reads and writes the app's own MMKV instance through its registry; it never creates one. */
export declare function createStorage<Schemas extends SchemaMap>(instance: StorageInstance, entries: { [Name in keyof Schemas]: StorageEntry<Schemas[Name]>; }): Storage<Schemas>;
/** Whose a stored value is: the person's goes with their data, the app's stays as it is. */
type StoredOwner = "app" | "person";
/** One part of what the app deletes. It may run again after a quit, and then finds less to delete. */
type DeletionStep = {
  /** What `report` is told when this step fails. */
  name: string;
  run: () => Promise<void> | void;
};
type DeletionOptions<Name extends PropertyKey> = {
  /** The key of the mark that says a deletion is under way; no entry of the registry has it. */
  markKey: string;
  /** Whose each entry of the registry is: a new entry does not compile until it has its line here. */
  owners: Record<Name, StoredOwner>;
  /** Ends the work that writes data. No write of it may come after this settles. */
  stop?: () => Promise<void> | void;
  /** Lets that work go on after a deletion that failed, also one that failed before `stop`. */
  resume?: () => void;
  /** Run in this order, after `stop` and before the stored values go. */
  steps: readonly DeletionStep[];
  /** Builds the error `run` rejects with, from the name of the step that failed and its throw. */
  report: (step: string, cause: unknown) => Error;
};
type Deletion = {
  /** Whether the app closed during a deletion, which `run` then finishes. */
  isUnfinished: () => boolean;
  /** Deletes all of the person's data. It rejects at the first step that fails. */
  run: () => Promise<void>;
};
export type { Deletion, DeletionOptions, DeletionStep, Storage, StorageEntry, StorageInstance, StoredOwner };