# Campus mobile

Expo SDK 58 + Expo Router app. Face matching uses the registered Cloudinary
reference selected by matric number and compares it with a camera capture on
the device.

## Configure the API

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the address of
the running `apps/web` app. For a phone on the same Wi-Fi, use the computer's
LAN IP instead of `localhost`. The web server needs its existing `DATABASE_URL`
and Cloudinary credentials configured.

The current sign-in identifies a record by matric number only. Use demo or
consenting volunteer records while developing; add a real authenticated student
session before exposing reference lookup to students broadly.

## Run on a device

This app has native camera and face-recognition modules, so it needs an EAS
development build rather than Expo Go. After changing native dependencies or
plugins, create and install a new build:

```bash
npm install
npx eas-cli build --profile development --platform android
npx expo start --dev-client
```

The bundled MobileFaceNet comparison is a prototype threshold and is not a
liveness check. Calibrate it using consenting genuine and impostor samples
before using the result to make attendance decisions.
