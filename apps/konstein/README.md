# Konstein offline example

The app imports `assets/konstein.db` on first launch, then reads crags and routes from the device's SQLite copy. Start it with `npx expo start` and open it on iOS or Android with Expo Go. The example is a local database query, not an API fetch.

## Project structure

Expo Router defines the main tabs in `src/app/(tabs)` and rock details in `src/app/rock/[id].js`. The root layout provides the bundled SQLite database to every screen. Shared screen logic is in `App.js` and `RockDetail.js`, and database queries are in `database/queries.js`.

## Rebuild the bundled data

With Python 3, run:

```sh
python3 scripts/import_konstein.py '/path/to/export.sql'
```

The input is a trusted phpMyAdmin/MySQL dump. The script selects the Konstein area, published rocks excluding zones 1 and 2, and their related routes, translations, topos, approved photo metadata and videos. Rocks with zone 0 or no zone are included: review these before publishing. Uploader names and email addresses, accounts, contacts and the original comment table are not included. Other records may contain attribution names. The database includes image filenames and topo paths, not the image files themselves.

The generated database is copied only when the device database does not already exist. Rebuilding the asset therefore updates fresh installs, not existing installations. Reinstall the development app to test a new seed; this deletes its local app data. For production, implement versioned remote synchronization and database migrations rather than deleting user data. The example does not yet update from the API.

A bundled copy reflects the export's age and cannot receive closure updates while offline. Check current access rules before climbing.

## Offline route comments

`routeComments.json` is a separate snapshot of comments publicly displayed on the Munichclimbs website. The app reads it offline and shows it with first-ascent information. To refresh it, run `python3 scripts/extract_public_comments.py`. The script downloads the public Konstein crag pages, matches unique route names and grades against the bundled SQLite database, and skips ambiguous or changed routes. Review any skipped routes. The snapshot is bundled with the app; automatic updates have not been implemented.
