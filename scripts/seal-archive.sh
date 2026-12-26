#!/bin/bash
# The archive is compiled without signing, so it carries no entitlements, and the export would then drop the
# app group that the widget reads from. An ad-hoc signature writes them in; the export replaces it with the real one.
set -euo pipefail
app="$1/Products/Applications/Kombiqo.app"
widget="$app/PlugIns/ExpoWidgetsTarget.appex"
for framework in "$app"/Frameworks/* "$widget"/Frameworks/*; do
  if [ -e "$framework" ]; then codesign --force --sign - "$framework"; fi
done
codesign --force --sign - --entitlements ios/ExpoWidgetsTarget/ExpoWidgetsTarget.entitlements "$widget"
codesign --force --sign - --entitlements ios/Kombiqo/Kombiqo.entitlements "$app"
for bundle in "$widget" "$app"; do
  codesign -d --entitlements - --xml "$bundle" 2>/dev/null | grep -q group.com.kombiqo.app || { echo "No app group in $bundle"; exit 1; }
done
echo "Version $(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$app/Info.plist") ($(/usr/libexec/PlistBuddy -c 'Print CFBundleVersion' "$app/Info.plist")), widget $(/usr/libexec/PlistBuddy -c 'Print CFBundleVersion' "$widget/Info.plist")"
/usr/libexec/PlistBuddy -c 'Print NSMotionUsageDescription' "$app/Info.plist" > /dev/null
