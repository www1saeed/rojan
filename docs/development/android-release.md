# Releasing the Android app

The app is offered as a signed APK on the GitHub releases page. Only the owner of the signing key can do
this; the key and its password never go into this repository, its CI or a chat.

The commands are for PowerShell, from the root of the repository. They need Java 21 and the Android SDK.

```powershell
$tools = (Get-ChildItem "$env:LOCALAPPDATA\Android\Sdk\build-tools" | Sort-Object { [version]$_.Name } | Select-Object -Last 1).FullName
$key = "$HOME\rojan-release.jks"
```

## Once: create the key

```powershell
keytool -genkeypair -keystore $key -alias rojan -keyalg RSA -keysize 4096 -validity 10000
```

`keytool` asks for a password and a name. The name becomes public with every APK; `Rojan` is enough.

**Keep a copy of the file and the password in two safe places.** Android accepts an update only if it is
signed with the same key. If the key is lost, everybody has to uninstall the app, which deletes their
events, and install a new one.

## Every release

1. The version in `apps/android/package.json` is higher than the last one, and CI is green on `main`.
2. Build, sign and check. `apksigner` asks for the password.

   ```powershell
   pnpm --filter @rojan/android apk:release
   ```

   ```powershell
   & "$tools\apksigner.bat" sign --ks $key --out rojan.apk apps\android\android\app\build\outputs\apk\release\app-release-unsigned.apk
   ```

   ```powershell
   & "$tools\apksigner.bat" verify --print-certs rojan.apk
   ```

   The SHA-256 digest must be the same as for the last release.

3. Install `rojan.apk` over the last release on a phone. Events must still be there, and a reminder must
   appear while the app is closed.
4. Create a GitHub release `app-vX.Y.Z` and attach `rojan.apk`. `*.apk` and `*.jks` are ignored by Git.
5. Enter version, address, size and SHA-256 checksum of the file in `config/android-release.json` and deploy
   the website, so that the page about installing offers it.

## Changing from a test APK

The APK from CI has another signature, and every CI run may have its own. Android refuses to replace one
with the other: save a backup, uninstall, install, restore the backup.
