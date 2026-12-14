# Stark Lift

A Hevy-style gym tracker for Android. It's fast, works offline, and comes with a library of more than 1,000 exercises.

## Install on your phone

1. Open the [latest release](../../releases/latest) on your Android phone.
2. Download `StarkLift-1.0.x.apk` and open it.
3. If Android asks, allow your browser to install unknown apps.

New builds install over the old one and keep your data, because every build is signed with the same key.

A new APK is built automatically each time code is pushed to `main`. You can also start a build by hand from **Actions → Build Android APK → Run workflow**.

## Features

- **Workout logging** – sets, reps and weight, plus set types: warm-up, normal, drop and failure. Each set shows what you did last time; tap it to copy.
- **Rest timer** – starts when you tick a set, with −15 / +15 / skip buttons. It vibrates and sends a notification when your rest is over, even if the app is closed.
- **Supersets, notes, replace and reorder exercises**, swipe a set to delete it, and an RPE column you can switch on.
- **Warm-up generator and plate calculator**, using your bar and plate sizes.
- **Routines and folders**. When a workout differs from its routine, the app offers to update the routine.
- **Ready-made programs** – Push Pull Legs, Upper/Lower, Full Body, 5×5 and a dumbbell home workout.
- **1,053 exercises** with images and instructions, searchable and filterable by muscle and equipment. You can add your own custom exercises and favourites.
- **Exercise progress** – charts for heaviest weight, estimated 1RM, best set, volume and reps; personal records; best weight for each rep count; full history.
- **PR detection** when you finish a workout, plus a weekly streak, calendar and history search.
- **Statistics** – sets per muscle group, workouts per month, and weekly duration, volume and reps.
- **Body measurements** – weight, body fat and 10 tape measurements, each with a chart.
- **Data** – JSON backup and restore, CSV export, and **import from Hevy** (Hevy → Settings → Export & Import Data → Export workouts).
- kg/lbs, km/mi and cm/in units, dark and light themes.

All data stays on the phone. Use **Profile → Settings → Back up everything** to keep a copy.

## Develop

```bash
npm install
npm run dev              # run in a browser at http://localhost:5173
npm run android:sync     # build and copy into the Android project (needs Node 24+)
npm run android:open     # open in Android Studio
```

Built with React, TypeScript, Vite, Zustand and Capacitor.

Exercise data and images come from the public-domain [Free Exercise DB](https://github.com/yuhonas/free-exercise-db). To rebuild the database, run `scripts/build_db.py`.
