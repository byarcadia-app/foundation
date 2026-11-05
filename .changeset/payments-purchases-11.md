---
"@byarcadia-app/payments": patch
---

The `react-native-purchases` peer accepts 11 beside 10, `^10.0.0 || ^11.0.0`. Nothing the Package
or its `./testing` fakes call changes between the two, so an app moves the SDK on its own schedule.
On iOS, 11.0.0 installs through CocoaPods only once the `PurchasesHybridCommon` 20.1.0 pod is
published, so an app on Expo SDK 57 stays on 10 until it is.
