---
title: 'Building SecureVault: AES-256 and Native Platform Channels in Flutter'
description: 'How a privacy vault disguises itself as ordinary utility apps, with AES-256 encryption, decoy vaults, and a launcher icon that changes to match.'
pubDate: '2026-01-18'
updatedDate: '2026-12-28'
authors:
  - jitendra-verma
toc: true
tags:
  - flutter
  - security
  - mobile
---

SecureVault is a privacy vault with a twist: from the outside it looks like one of four ordinary apps (a calculator, a notes app, a clock or a mood journal), but the right PIN opens an encrypted store for your photos, videos and notes. This post walks through the two pieces I found most interesting: **encryption on the device** and the **native platform channel** that makes the disguise convincing.

## Why encrypt on the device

The point of a vault is that someone holding a copy of your files still can't open them without the PIN. So files are encrypted with AES-256 on the phone, and they never leave it unless you make a backup yourself.

<div class="callout" data-callout="warning">
  <p><strong>Security note:</strong> never write your own cipher. SecureVault uses AES from an existing Dart package and only adds the code around it.</p>
</div>

## From a PIN to a key

The PIN is never used as the key directly. It goes through a key derivation step together with a random salt that is made once on each phone. The same PIN on two phones gives two different keys.

Every file also gets its own random IV, which is stored in front of the encrypted bytes. Two copies of the same photo look nothing alike once they are encrypted.

## The disguise: changing the launcher icon

Flutter can't change a launcher icon by itself, because that belongs to the platform. A **platform channel** lets the Dart code ask Kotlin to do it. This is a simplified version of the Dart side:

```dart
static const _channel = MethodChannel('disguise');

Future<void> setDisguise(String id) =>
    _channel.invokeMethod('setDisguise', {'id': id});
```

On Android, each disguise is an `activity-alias` in the manifest, with its own name and icon. Switching means enabling one alias and disabling the rest:

```kotlin
fun setEnabled(name: String, enabled: Boolean) {
    packageManager.setComponentEnabledSetting(
        ComponentName(packageName, name),
        if (enabled) PackageManager.COMPONENT_ENABLED_STATE_ENABLED
        else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
        PackageManager.DONT_KILL_APP,
    )
}
```

<div class="callout" data-callout="tip">
  <p><strong>Order matters:</strong> enable the new alias before you disable the old one, so the app always has an entry in the launcher.</p>
</div>

Timing matters too. Swapping the icon while the app is on screen can close it, so the app waits and makes the change after you leave.

## Decoy vaults and auto-lock

Every vault has its own PIN, and one vault can make others. A decoy vault with harmless content gives you something to open if someone insists on seeing inside.

By default the vault locks as soon as you leave the app, and you can choose a longer delay in settings. Locking drops the key from the app's state and deletes any decrypted temporary files:

```dart
void onLeft() {
  if (autoLockSeconds == 0) {
    lock();
  } else {
    leftAt = DateTime.now(); // checked again when the app comes back
  }
}
```

There is one exception. Opening the camera, a file picker or a share sheet also sends the app to the background, so those don't lock the vault.

## Takeaways

- Encrypt on the device, and keep the key only while the vault is open.
- Platform channels are the way in whenever Flutter needs something only the operating system can do.
- A good disguise is as much UX as it is engineering. Each one has to work as a real app.

If you want to try it, SecureVault is on the [Play Store](https://play.google.com/store/apps/details?id=com.shravangoswami.securevault).
