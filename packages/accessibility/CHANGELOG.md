# @byarcadia-app/accessibility

## 0.1.0

### Minor Changes

- 8d6f168: First release. `useReduceMotion()` and `useReduceTransparency()` follow each system setting live. A
  mount starts from the last value the session read; before the first answer, from Reanimated's launch
  value or `false`. `ReduceMotionBridge`, rendered once at the root, carries a Reduce Motion change
  after launch to Reanimated, and mounts nothing while the setting holds its launch value.
