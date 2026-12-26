import ExpoModulesCore
import QuartzCore

// iPhones with a 120 Hz screen run timers at 60 Hz unless each one asks for more. React Native and expo-gl do not ask,
// so every display link that names no rate of its own asks here when it starts. A phone without such a screen, or one that
// saves power, keeps its own pace. The other half is CADisableMinimumFrameDurationOnPhone in app.config.ts.
public class SmoothDisplaySubscriber: ExpoAppDelegateSubscriber {
  // Runs before the app starts, so no display link has been made yet.
  public func subscriberDidRegister() {
    guard let plain = class_getInstanceMethod(CADisplayLink.self, #selector(CADisplayLink.add(to:forMode:))),
          let smooth = class_getInstanceMethod(CADisplayLink.self, #selector(CADisplayLink.kombiqoAdd(to:forMode:))) else { return }
    method_exchangeImplementations(plain, smooth)
  }
}

extension CADisplayLink {
  @objc fileprivate func kombiqoAdd(to runLoop: RunLoop, forMode mode: RunLoop.Mode) {
    let asked = preferredFrameRateRange, none = CAFrameRateRange.default
    if asked.minimum == none.minimum && asked.maximum == none.maximum {
      preferredFrameRateRange = CAFrameRateRange(minimum: 80, maximum: 120, preferred: 120)
    }
    // The two were exchanged: this is Apple's own method.
    kombiqoAdd(to: runLoop, forMode: mode)
  }
}
