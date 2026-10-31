import { RuleTester } from "oxlint/plugins-dev";

import { noManualMemoizationRule } from "./no-manual-memoization.ts";

function memoized(hook: string) {
  return [{ messageId: "manualMemoization", data: { hook } }];
}

new RuleTester().run("no-manual-memoization", noManualMemoizationRule, {
  valid: [
    { name: "another hook", code: "const [count, setCount] = useState(0);" },
    {
      name: "useCallback nested in useFocusEffect",
      code: "useFocusEffect(useCallback(() => refetch(), [refetch]));",
    },
    {
      name: "useCallback handed to useFocusEffect by name",
      code: "const onFocus = useCallback(() => refetch(), [refetch]); useFocusEffect(onFocus);",
    },
  ],
  invalid: [
    {
      name: "useMemo",
      code: "const total = useMemo(() => sum(items), [items]);",
      errors: memoized("useMemo"),
    },
    {
      name: "a useCallback passed to a prop",
      code: "const onPress = useCallback(() => save(), [save]); const b = <Button onPress={onPress} />;",
      errors: memoized("useCallback"),
    },
    {
      name: "through the React namespace",
      code: "const total = React.useMemo(() => sum(items), [items]);",
      errors: memoized("useMemo"),
    },
    {
      name: "a bracketed namespace member",
      code: 'const onPress = React["useCallback"](() => save(), [save]);',
      errors: memoized("useCallback"),
    },
    {
      name: "useMemo inside useFocusEffect",
      code: "useFocusEffect(useMemo(() => () => refetch(), [refetch]));",
      errors: memoized("useMemo"),
    },
  ],
});
