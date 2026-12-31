# Testing an app that uses ui

Part of the `byarcadia-app-ui` skill. Read it to write a test of a screen that renders the Package.

## Testing

The Package ships no `./testing` entry: the app's modules reach it only through `UiProvider`, so a
test passes fakes of them there. A fake `expo-glass-effect` answers both gates and renders
`GlassView` as a plain view; a fake `expo-symbols` renders `SymbolView` as one, and a fake
`expo-blur` its `BlurView`, for a screen with a `ScrollHeader`. A fake
`expo-haptics` holds `ImpactFeedbackStyle` with `Light`, `Medium` and `Heavy`, and
`NotificationFeedbackType` with `Success`, `Warning` and `Error`, spelled as the SDK spells them,
and the three calls `impactAsync`, `notificationAsync` and `selectionAsync`. The colour scheme
reaches the Package only through the read and the write the app passes, so a test passes a pair
over a variable in memory. The Package's
peers ship native code or plain JavaScript the app's tests swap whole; a stand-in holds at least
what the Package calls. `react-native-keyboard-controller` and `react-native-safe-area-context`
each ship their own mock, under `jest/`, which the app's tests can take as their stand-in:

| peer                               | the Package calls                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heroui-native`                    | `Button` with `hitSlop`, `Button.Label` with a `className`, `Typography` with `type`, `color`, `weight` and `numberOfLines`, `ListGroup` with `Item`, `ItemPrefix` and `ItemSuffix`, `Separator`, `Switch` with `isSelected`, `onSelectedChange` and `animation`, `Switch.Thumb` with `animation`, `Toast` with `Title` and `Action`, `Alert` with `status`, `Indicator`, `Content` and `Title`, `HeroUINativeProvider` with `config`, its `toast.contentWrapper` included, `cn`, `useThemeColor` and, for a soft `headerEdge` or a sheet's `footer`, `colorKit.getAlpha()` and `colorKit.setAlpha()` with `hex()` on its result |
| `react-native`                     | `Alert.alert`, `Linking.openURL`, `Share.share`, `View`, `Pressable` with `hitSlop`, `Text` with `onLayout` and `selectable`, `ScrollView` with `contentInset`, `useWindowDimensions` with `fontScale`, `measureInWindow()` on a `View` and on the scroll host `getNativeScrollRef()` returns, `children`, `textContent` and `getBoundingClientRect()` on a `View` where its ref has them, and `AccessibilityInfo`: `isReduceMotionEnabled`, `isReduceTransparencyEnabled` and `addEventListener`                                                                                                                                |
| `uniwind`                          | `withUniwind`, in auto mode and with a manual `style` mapping, `Uniwind.setTheme`, `useUniwind`, for `theme` and `hasAdaptiveThemes`, `useCSSVariable` with one name and with a list and, for a soft `headerEdge` or a sheet's `footer`, `useResolveClassNames`                                                                                                                                                                                                                                                                                                                                                                  |
| `react-native-reanimated`          | `Animated.View`, `Animated.ScrollView`, `Animated.FlatList` with `ListHeaderComponent`, `ListFooterComponent` and `ItemSeparatorComponent`, `useSharedValue`, `useDerivedValue`, `useAnimatedScrollHandler`, `useAnimatedStyle`, `useAnimatedReaction`, `makeMutable`, `withTiming`, `withSpring`, `withRepeat`, `cancelAnimation`, `Easing`, `interpolate`, `Extrapolation`, and `get()` and `set()` on a shared value; `ReduceMotion`, `ReducedMotionConfig` and `useReducedMotion`, all in its own mock, `react-native-reanimated/mock`                                                                                       |
| `react-native-worklets`            | `scheduleOnRN`, in its own mock, `react-native-worklets/src/mock`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `react-native-gesture-handler`     | `GestureHandlerRootView` with `style`, `GestureDetector`, `usePanGesture` with `testID`, `activeOffsetX`, `failOffsetY`, `onBegin`, `onActivate`, `onUpdate` and `onDeactivate`, and `GestureStateManager.fail`, which its own `react-native-gesture-handler/jestSetup` mocks at the native module                                                                                                                                                                                                                                                                                                                               |
| `react-native-keyboard-controller` | `KeyboardProvider`, `KeyboardAwareScrollView` with `getNativeScrollRef()` and `scrollTo()` on its ref, `KeyboardEvents.addListener()` and `remove()` on the subscription it returns, `useReanimatedFocusedInput` and `useReanimatedKeyboardAnimation`, with `get()` on the `input`, `progress` and `height` they return                                                                                                                                                                                                                                                                                                          |
| `react-native-safe-area-context`   | `useSafeAreaInsets` and `SafeAreaView` with `edges`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

keyboard-controller's mock renders `KeyboardAwareScrollView` as the Jest `ScrollView` of
`@react-native/jest-preset`. That `ScrollView`'s `getNativeScrollRef()` returns `undefined`. The
mock's `KeyboardEvents.addListener()` never calls its listener. A test that renders a screen with a
`keyboardBlock` runs without throwing, but the scaffold neither scrolls the block nor squeezes it. A
test of `keyboardBlock` stubs three calls:

- `getNativeScrollRef()` returns an object whose `measureInWindow()` calls back with the scroll
  host's frame.
- `measureInWindow()` on the block's `View` calls back with the block's frame. The mock's
  `useReanimatedFocusedInput` places the focused input at an `absoluteY` of 100, and the block's
  frame must contain it. The preset shares one `measureInWindow()` mock across every `View`,
  `Text`, `TextInput` and `ScrollView`, so the stub answers for all of them, not only the block.
- `KeyboardEvents.addListener()` keeps each listener by its event name and returns `{ remove }`.
  The test calls the `keyboardWillShow` listener with an event that holds the keyboard's `height`
  and `duration`.

`scrollTo()` is already a mock on the Jest `ScrollView`, so it needs no stub and the test asserts on
it. That `ScrollView` never fires `onScroll`, so each `scrollTo()` starts from an offset of 0.
