import { definePlugin } from "@oxlint/plugins";
import type { Plugin } from "@oxlint/plugins";

import { noChainedTypeAssertionsRule } from "#upstream/rules/no-chained-type-assertions.ts";
import { noConditionalEmptyObjectSpreadRule } from "#upstream/rules/no-conditional-empty-object-spread.ts";
import { noKnownValueWideningRule } from "#upstream/rules/no-known-value-widening.ts";
import { noModuleMockingRule } from "#upstream/rules/no-module-mocking.ts";
import { noObjectParametersRule } from "#upstream/rules/no-object-parameters.ts";
import { noReduceAccumulatorCopyRule } from "#upstream/rules/no-reduce-accumulator-copy.ts";
import { noReflectApplyRule } from "#upstream/rules/no-reflect-apply.ts";
import { noReflectGetRule } from "#upstream/rules/no-reflect-get.ts";
import { noRuntimeTypeofRule } from "#upstream/rules/no-runtime-typeof.ts";
import { noForbiddenTermInSymbolNamesRule as noShapeInSymbolNamesRule } from "#upstream/rules/no-shape-in-symbol-names.ts";
import { noUnknownParametersRule } from "#upstream/rules/no-unknown-parameters.ts";
import { noUnknownReturnsRule } from "#upstream/rules/no-unknown-returns.ts";
import { noUnknownTypeAliasesRule } from "#upstream/rules/no-unknown-type-aliases.ts";
import { noUnsafeDictionaryTypeRule } from "#upstream/rules/no-unsafe-dictionary-type.ts";
import { noWidenThenAssertRule } from "#upstream/rules/no-widen-then-assert.ts";
import { requireSafetyCommentForTypeAssertionRule } from "#upstream/rules/require-safety-comment-for-type-assertion.ts";

import { noAnimatedColorRule } from "./rules/no-animated-color.ts";
import { noAnimationCallbackWithoutReduceMotionRule } from "./rules/no-animation-callback-without-reduce-motion.ts";
import { noAsyncTransactionCallbackRule } from "./rules/no-async-transaction-callback.ts";
import { noCardSpacingClassRule } from "./rules/no-card-spacing-class.ts";
import { noCollapsedListGroupContentRule } from "./rules/no-collapsed-list-group-content.ts";
import { noCrossPlatformBranchRule } from "./rules/no-cross-platform-branch.ts";
import { noDatabaseOpenOutsideClientRule } from "./rules/no-database-open-outside-client.ts";
import { noDynamicClassNameRule } from "./rules/no-dynamic-class-name.ts";
import { noDynamicProcessEnvRule } from "./rules/no-dynamic-process-env.ts";
import { noGlassViewOutsideIconButtonRule } from "./rules/no-glass-view-outside-icon-button.ts";
import { noHardcodedJsxTextRule } from "./rules/no-hardcoded-jsx-text.ts";
import { noHerouiButtonOutsideButtonRule } from "./rules/no-heroui-button-outside-button.ts";
import { noInlineFocusEffectCallbackRule } from "./rules/no-inline-focus-effect-callback.ts";
import { noLiveQueryRule } from "./rules/no-live-query.ts";
import { noManualMemoizationRule } from "./rules/no-manual-memoization.ts";
import { noPaddingInClassAndStyleRule } from "./rules/no-padding-in-class-and-style.ts";
import { noPressableAroundChipRule } from "./rules/no-pressable-around-chip.ts";
import { noReanimatedRunOnRule } from "./rules/no-reanimated-run-on.ts";
import { noReferenceImportRule } from "./rules/no-reference-import.ts";
import { noSharedValuePropertyAccessRule } from "./rules/no-shared-value-property-access.ts";
import { noStyleSheetCreateRule } from "./rules/no-stylesheet-create.ts";
import { noUseTranslationReturnTypeRule } from "./rules/no-use-translation-return-type.ts";

// Each rule registers under its kebab-case name; `upstream/UPSTREAM.md` records the vendored ones.
const plugin: Plugin = definePlugin({
  meta: { name: "anti-slop" },
  rules: {
    // Vendored from dmmulroy/anti-slop.
    "no-chained-type-assertions": noChainedTypeAssertionsRule,
    "no-conditional-empty-object-spread": noConditionalEmptyObjectSpreadRule,
    "no-known-value-widening": noKnownValueWideningRule,
    "no-module-mocking": noModuleMockingRule,
    "no-object-parameters": noObjectParametersRule,
    "no-reduce-accumulator-copy": noReduceAccumulatorCopyRule,
    "no-reflect-apply": noReflectApplyRule,
    "no-reflect-get": noReflectGetRule,
    "no-runtime-typeof": noRuntimeTypeofRule,
    "no-shape-in-symbol-names": noShapeInSymbolNamesRule,
    "no-unknown-parameters": noUnknownParametersRule,
    "no-unknown-returns": noUnknownReturnsRule,
    "no-unknown-type-aliases": noUnknownTypeAliasesRule,
    "no-unsafe-dictionary-type": noUnsafeDictionaryTypeRule,
    "no-widen-then-assert": noWidenThenAssertRule,
    "require-safety-comment-for-type-assertion": requireSafetyCommentForTypeAssertionRule,

    // First-party: traps byArcadia's Expo apps and repositories meet, which oxlint's built-in rules
    // do not cover.
    "no-animated-color": noAnimatedColorRule,
    "no-animation-callback-without-reduce-motion": noAnimationCallbackWithoutReduceMotionRule,
    "no-async-transaction-callback": noAsyncTransactionCallbackRule,
    "no-card-spacing-class": noCardSpacingClassRule,
    "no-collapsed-list-group-content": noCollapsedListGroupContentRule,
    "no-cross-platform-branch": noCrossPlatformBranchRule,
    "no-database-open-outside-client": noDatabaseOpenOutsideClientRule,
    "no-dynamic-class-name": noDynamicClassNameRule,
    "no-dynamic-process-env": noDynamicProcessEnvRule,
    "no-glass-view-outside-icon-button": noGlassViewOutsideIconButtonRule,
    "no-hardcoded-jsx-text": noHardcodedJsxTextRule,
    "no-heroui-button-outside-button": noHerouiButtonOutsideButtonRule,
    "no-inline-focus-effect-callback": noInlineFocusEffectCallbackRule,
    "no-live-query": noLiveQueryRule,
    "no-manual-memoization": noManualMemoizationRule,
    "no-padding-in-class-and-style": noPaddingInClassAndStyleRule,
    "no-pressable-around-chip": noPressableAroundChipRule,
    "no-reanimated-run-on": noReanimatedRunOnRule,
    "no-reference-import": noReferenceImportRule,
    "no-shared-value-property-access": noSharedValuePropertyAccessRule,
    "no-stylesheet-create": noStyleSheetCreateRule,
    "no-use-translation-return-type": noUseTranslationReturnTypeRule,
  },
});

export default plugin;
