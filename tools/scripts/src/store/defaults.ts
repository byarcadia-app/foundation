// zod/mini names its default wrapper `_default`; the lint rule against a dangling underscore reads
// the name at each call, so it is renamed once here.

export { _default as withDefault } from "zod/mini";
