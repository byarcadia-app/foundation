import { RuleTester } from "oxlint/plugins-dev";

import { noCollapsedListGroupContentRule } from "./no-collapsed-list-group-content.ts";

const collapsed = [{ messageId: "collapsedContent" }];
const squeezed = [{ messageId: "valueBesideContent" }];
const HEROUI = 'import { ListGroup } from "heroui-native";';
const CONTENT =
  "<ListGroup.ItemContent><ListGroup.ItemTitle>{title}</ListGroup.ItemTitle></ListGroup.ItemContent>";

new RuleTester().run("no-collapsed-list-group-content", noCollapsedListGroupContentRule, {
  valid: [
    {
      name: "a growing class on the content",
      code: `${HEROUI} <ListGroup.ItemContent className="flex-1 gap-1" />;`,
    },
    {
      name: "flex-none on another part",
      code: `${HEROUI} <ListGroup.ItemSuffix className="flex-none" />;`,
    },
    {
      name: "a list group of the app's own",
      code: 'import { ListGroup } from "./list-group"; <ListGroup.ItemContent className="flex-none" />;',
    },
    {
      name: "a bare title beside a value",
      code: `${HEROUI} <ListGroup.Item><ListGroup.ItemTitle>{title}</ListGroup.ItemTitle><ListGroup.ItemSuffix className="flex-1"><Typography truncate>{value}</Typography></ListGroup.ItemSuffix></ListGroup.Item>;`,
    },
    {
      name: "a switch beside the content",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}<ListGroup.ItemSuffix><Switch isSelected={on} /></ListGroup.ItemSuffix></ListGroup.Item>;`,
    },
    {
      name: "a conditional icon suffix beside the content",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}{selected ? <ListGroup.ItemSuffix><Icon name="checkmark" /></ListGroup.ItemSuffix> : null}</ListGroup.Item>;`,
    },
    {
      name: "the content with no suffix",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}</ListGroup.Item>;`,
    },
  ],
  invalid: [
    {
      name: "flex-none",
      code: `${HEROUI} <ListGroup.ItemContent className="flex-none" />;`,
      errors: collapsed,
    },
    {
      name: "an important modifier",
      code: `${HEROUI} <ListGroup.ItemContent className="!flex-none" />;`,
      errors: collapsed,
    },
    {
      name: "flex-initial in a template",
      code: `${HEROUI} <ListGroup.ItemContent className={\`flex-initial\`} />;`,
      errors: collapsed,
    },
    {
      name: "grow-0 behind a variant",
      code: `${HEROUI} <ListGroup.ItemContent className="gap-1 dark:grow-0" />;`,
      errors: collapsed,
    },
    {
      name: "flex-none through a const",
      code: `${HEROUI} const CLS = "flex-none"; <ListGroup.ItemContent className={CLS} />;`,
      errors: collapsed,
    },
    {
      name: "a value beside the content",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}<ListGroup.ItemSuffix className="flex-row gap-1.5"><Typography>{value}</Typography><Icon name="chevron.right" /></ListGroup.ItemSuffix></ListGroup.Item>;`,
      errors: squeezed,
    },
    {
      name: "a conditional value beside the content",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}<ListGroup.ItemSuffix>{value === null ? null : <Typography>{value}</Typography>}</ListGroup.ItemSuffix></ListGroup.Item>;`,
      errors: squeezed,
    },
    {
      name: "a react-native Text wrapped in a View",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}<ListGroup.ItemSuffix><View><Text>{value}</Text></View></ListGroup.ItemSuffix></ListGroup.Item>;`,
      errors: squeezed,
    },
    {
      name: "a conditional suffix holding a value",
      code: `${HEROUI} <ListGroup.Item>${CONTENT}{shown ? <ListGroup.ItemSuffix><Typography>{value}</Typography></ListGroup.ItemSuffix> : null}</ListGroup.Item>;`,
      errors: squeezed,
    },
  ],
});
