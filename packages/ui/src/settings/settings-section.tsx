import { cn, ListGroup, Separator, Switch } from "heroui-native";
import { Children, Fragment, isValidElement } from "react";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { IconSymbol } from "#src/buttons/icon-symbol.tsx";
import { useUi } from "#src/provider/ui-provider.tsx";

import { useSwitchColors } from "./use-switch-colors.ts";
import type { SwitchOffColors, SwitchOnColors } from "./use-switch-colors.ts";

/** The glyph at the head of a row. */
const ROW_ICON_SIZE = 19;
/** The ↗ of a row that leaves the app, the size of `ListGroup`'s own chevron. */
const SUFFIX_ICON_SIZE = 16;

/** A value goes with whether it wraps under the title, as it does at an accessibility text size. */
type RowValue =
  | {
      /** At the end of the row; under the title when `isStacked`. */
      value: string;
      isStacked: boolean;
    }
  | { value?: never; isStacked?: never };

/** How a row's title reads: `link` marks an action, such as "Restore purchase", in place of a place to go. */
export type SettingsRowVariant = "default" | "link";

const TITLE_CLASS: Record<SettingsRowVariant, string> = {
  default: "text-[17px] leading-[22px] text-foreground",
  // HeroUI's `--link`, which the app's theme sets: `foreground` until it does.
  link: "text-[17px] leading-[22px] text-link",
};

/** A row's parts that take classes, merged over ui's own with HeroUI's `cn`. */
export type SettingsRowClassNames = {
  /** The row itself; an `active:` class holds while it is pressed. */
  row?: string | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
};

export type SettingsRowProps = RowValue & {
  title: string;
  classNames?: SettingsRowClassNames;
  /** `link` draws the title in the theme's link colour; `default` by default. */
  variant?: SettingsRowVariant;
  /** Under the title, such as a reminder's "Morning and evening". */
  subtitle?: string;
  /** An SF Symbol at the head of the row, tinted `accent`. */
  icon?: string;
  /** `push` opens a screen of the app, `out` leaves it, `none` has neither; `none` by default. */
  suffix?: "push" | "out" | "none";
  /** A control at the end of the row, such as a switch, in place of the suffix. */
  control?: ReactNode;
  onPress?: () => void;
  /** Mutes the title, takes no press and reads as dimmed; a `control` is the app's to disable. */
  isDisabled?: boolean;
  /** The title, the subtitle and the value by default, so VoiceOver names no symbol the row draws. */
  accessibilityLabel?: string;
  /**
   * `button` by default, and `text` for a row with no `onPress`, `control` or `isDisabled`. A row
   * whose `control` is only drawn, such as a placeholder bar, passes `text`.
   */
  accessibilityRole?: "button" | "link" | "switch" | "text";
  accessibilityState?: { checked: boolean };
  /** Spoken for a mark the eye reads, such as the ↗ of a row that leaves the app. */
  accessibilityHint?: string;
  /** On the pressable of the row: the automation id, such as `settings.reminders`. */
  testID?: string;
};

function Suffix({ suffix, control }: Pick<SettingsRowProps, "suffix" | "control">): ReactNode {
  if (control !== undefined) {
    return <ListGroup.ItemSuffix>{control}</ListGroup.ItemSuffix>;
  }
  if (suffix === "push") {
    return <ListGroup.ItemSuffix />;
  }
  if (suffix === "out") {
    return (
      <ListGroup.ItemSuffix>
        <IconSymbol name="arrow.up.right" size={SUFFIX_ICON_SIZE} color="muted" />
      </ListGroup.ItemSuffix>
    );
  }
  return null;
}

/** One row of a section: the title, what sits under it or beside it, and its mark at the end. */
export function SettingsRow({
  title,
  classNames,
  variant = "default",
  subtitle,
  value,
  isStacked = false,
  icon,
  suffix = "none",
  control,
  onPress,
  isDisabled = false,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  accessibilityHint,
  testID,
}: SettingsRowProps): ReactNode {
  const isValueBeside = value !== undefined && !isStacked;
  const spoken = [title, subtitle, value].filter(Boolean).join(", ");
  const readsAsText = onPress === undefined && control === undefined && !isDisabled;

  return (
    <ListGroup.Item
      accessibilityRole={accessibilityRole ?? (readsAsText ? "text" : "button")}
      accessibilityLabel={accessibilityLabel ?? spoken}
      accessibilityState={accessibilityState}
      accessibilityHint={accessibilityHint}
      testID={testID}
      onPress={onPress}
      // React Native's `Pressable` adds it to `accessibilityState`, so VoiceOver reads it dimmed.
      {...(isDisabled ? { disabled: true } : {})}
      className={cn("min-h-[52px] gap-x-3 px-4 py-2.5", classNames?.row) || ""}>
      {icon === undefined ? null : (
        <ListGroup.ItemPrefix>
          <IconSymbol name={icon} size={ROW_ICON_SIZE} color="accent" />
        </ListGroup.ItemPrefix>
      )}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text
          className={cn(TITLE_CLASS[variant], isDisabled && "text-muted", classNames?.title) || ""}>
          {title}
        </Text>
        {subtitle === undefined ? null : (
          <Text className={cn("text-[13px] leading-[18px] text-muted", classNames?.subtitle) || ""}>
            {subtitle}
          </Text>
        )}
        {value !== undefined && isStacked ? (
          <Text className="text-[17px] leading-[22px] text-muted">{value}</Text>
        ) : null}
      </View>
      {isValueBeside ? (
        <Text className="text-[17px] leading-[22px] text-muted">{value}</Text>
      ) : null}
      <Suffix suffix={suffix} control={control} />
    </ListGroup.Item>
  );
}

/** A switch row's parts that take classes, merged with HeroUI's `cn` as a `SettingsRow`'s are. */
export type SwitchRowClassNames = Pick<SettingsRowClassNames, "row" | "title"> & {
  /** The root of HeroUI's `Switch`, such as its size. */
  switch?: string | undefined;
  /** The thumb of HeroUI's `Switch`, such as its size. */
  thumb?: string | undefined;
};

export type SwitchRowProps = {
  classNames?: SwitchRowClassNames;
  /** The track and the thumb of an off switch, by palette token; HeroUI's colours by default. */
  offColors?: SwitchOffColors;
  /** The track and the thumb of an on switch, by palette token; HeroUI's colours by default. */
  onColors?: SwitchOnColors;
  /** The row's title, which VoiceOver reads as the switch's name. */
  label: string;
  /** What VoiceOver adds after the name and the state, such as what the switch changes. */
  hint?: string;
  /** An SF Symbol at the head of the row, tinted `accent`. */
  icon?: string;
  value: boolean;
  /** Told the value the person asks for; the row shows it once `value` carries it. */
  onToggle: (next: boolean) => void;
  /** On the pressable of the row: the automation id, such as `settings.haptics`. */
  testID?: string;
};

/**
 * A row that is itself the switch: a tap anywhere on it toggles, and VoiceOver reads one switch.
 * It plays the selection haptic after `onToggle`, so a haptics switch turned on is felt.
 */
export function SwitchRow({
  label,
  classNames,
  offColors,
  onColors,
  hint,
  icon,
  value,
  onToggle,
  testID,
}: SwitchRowProps): ReactNode {
  const { haptics } = useUi("SwitchRow");
  const colors = useSwitchColors(offColors, onColors);

  const toggle = () => {
    onToggle(!value);
    haptics.selection();
  };

  return (
    <SettingsRow
      title={label}
      classNames={{ row: classNames?.row, title: classNames?.title }}
      {...(icon === undefined ? {} : { icon })}
      {...(hint === undefined ? {} : { accessibilityHint: hint })}
      {...(testID === undefined ? {} : { testID })}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={toggle}
      // The row is the control; the switch is its picture.
      control={
        <Switch
          isSelected={value}
          onSelectedChange={toggle}
          accessible={false}
          className={classNames?.switch ?? ""}
          {...colors.root}>
          <Switch.Thumb className={classNames?.thumb ?? ""} {...colors.thumb} />
        </Switch>
      }
    />
  );
}

/** A section's parts that take classes, merged over ui's own with HeroUI's `cn`. */
export type SettingsSectionClassNames = {
  card?: string | undefined;
  /** The hairline between two rows. */
  separator?: string | undefined;
};

export type SettingsSectionProps = {
  classNames?: SettingsSectionClassNames;
  /** Over the card, in capitals. */
  title?: string;
  /** Under the card: what the section's rows do not say. */
  note?: string;
  /** The rows; a `null` row drops out with its separator. */
  children: ReactNode;
};

/** One card of rows, with an optional title over it and an optional note under it. */
export function SettingsSection({
  title,
  note,
  classNames,
  children,
}: SettingsSectionProps): ReactNode {
  const rows = Children.toArray(children);

  return (
    <View className="gap-1.5">
      {title === undefined ? null : (
        <Text
          accessibilityRole="header"
          className="px-4 text-[13px] leading-[18px] font-semibold tracking-[0.78px] text-muted uppercase">
          {title}
        </Text>
      )}
      <ListGroup className={cn("rounded-2xl", classNames?.card) || ""}>
        {rows.map((row, index) => (
          <Fragment key={isValidElement(row) ? row.key : index}>
            {index > 0 ? <Separator className={classNames?.separator ?? ""} /> : null}
            {row}
          </Fragment>
        ))}
      </ListGroup>
      {note === undefined ? null : (
        <Text className="px-4 text-[13px] leading-[18px] text-muted">{note}</Text>
      )}
    </View>
  );
}
