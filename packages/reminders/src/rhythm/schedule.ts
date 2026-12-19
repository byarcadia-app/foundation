import { remindedWeekdays } from "#src/days/reminder.ts";
import type { ReminderSetting, Weekday } from "#src/days/reminder.ts";
import type { ReminderRequest, ReminderTriggerTypes } from "#src/notifications/notifications.ts";

/**
 * A weekly trigger's `weekday` is 1 for Sunday to 7 for Saturday, while `WEEKDAYS` starts on Monday.
 * Spelled out per day: an `index + 1` would be off by one for six days of seven.
 */
const IOS_WEEKDAY = {
  sunday: 1,
  monday: 2,
  tuesday: 3,
  wednesday: 4,
  thursday: 5,
  friday: 6,
  saturday: 7,
} satisfies Record<Weekday, number>;

/** What names a reminder and fills its notification. */
type ReminderNaming<Content> = {
  idPrefix: string;
  content: (weekday: Weekday) => Content;
};

/**
 * What a rhythm schedules. One trigger carries one content, so a daily rhythm is one daily trigger
 * only while every weekday's content is the same, and one weekly trigger per day otherwise.
 */
export function reminderRequests<Content, Types extends ReminderTriggerTypes>(
  setting: ReminderSetting,
  { idPrefix, content }: ReminderNaming<Content>,
  types: Types,
): ReminderRequest<Content, Types>[] {
  const { hour, minute } = setting.time;
  const days = remindedWeekdays(setting).map((weekday) => ({ weekday, content: content(weekday) }));
  const [first] = days;

  if (setting.cadence === "daily" && first && sameContent(days.map((day) => day.content))) {
    return [
      {
        identifier: `${idPrefix}0`,
        content: first.content,
        trigger: { type: types.DAILY, hour, minute },
      },
    ];
  }

  return days.map((day, index) => ({
    identifier: `${idPrefix}${index}`,
    content: day.content,
    trigger: { type: types.WEEKLY, weekday: IOS_WEEKDAY[day.weekday], hour, minute },
  }));
}

/** Content crosses to the native module as JSON, so equal JSON is the same notification. */
function sameContent(contents: readonly unknown[]): boolean {
  const [first, ...rest] = contents.map((content) => JSON.stringify(content));
  return rest.every((json) => json === first);
}
