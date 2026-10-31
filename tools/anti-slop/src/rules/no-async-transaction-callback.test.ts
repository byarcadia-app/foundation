import { RuleTester } from "oxlint/plugins-dev";

import { noAsyncTransactionCallbackRule } from "./no-async-transaction-callback.ts";

const errors = [{ messageId: "asyncTransactionCallback" }];

new RuleTester().run("no-async-transaction-callback", noAsyncTransactionCallbackRule, {
  valid: [
    { name: "a synchronous arrow", code: "db.transaction((tx) => { deletePosts(tx).run(); });" },
    {
      name: "a synchronous function expression",
      code: "db.transaction(function (tx) { replaceTags(tx).run(); });",
    },
    {
      name: "a named callback, whose kind is a type question",
      code: "db.transaction(replaceAll);",
    },
    {
      name: "an async callback to another method",
      code: "queue.run(async () => { await flush(); });",
    },
  ],
  invalid: [
    {
      name: "an async arrow",
      code: "db.transaction(async (tx) => { await deletePosts(tx); });",
      errors,
    },
    {
      name: "an async function expression",
      code: "db.transaction(async function (tx) { await replaceTags(tx); });",
      errors,
    },
    {
      name: "a bracketed member",
      code: 'db["transaction"](async (tx) => { await deletePosts(tx); });',
      errors,
    },
    {
      name: "a nested transaction with options",
      code: 'tx.transaction(async (inner) => {}, { behavior: "immediate" });',
      errors,
    },
  ],
});
