# common-datasets

Common, non-sensitive reference datasets: time zones, states, icon names, emojis, file
types. An app does not ship these in its own code. It reads the one it needs from this
repository the first time it is asked for, stores it in its own database, and reads the
database from then on.

**Nothing private belongs here.** This repository is public. No client data, no
personal data, no secrets, nothing an app's users entered.

## The reference file

[`datasets.json`](datasets.json) lists every dataset. An app finds a dataset's file
through it.

| Field | Meaning |
|---|---|
| `name` | What an app asks for, for example `timezones` |
| `collection` | The database collection the app stores it in. Always starts with `dataset_` |
| `file` | The file in this repository, for example `data/timezones.json` |
| `key` | The field one row can be looked up by, or `null` |
| `rows`, `bytes`, `sha256` | What the app checks the download against before it stores anything |
| `description`, `source`, `license` | What it is and where it came from |

## The datasets

| Name | Collection | File | Rows |
|---|---|---|---|
| `timezones` | `dataset_timezones` | `data/timezones.json` | 107 |
| `us-states` | `dataset_us_states` | `data/us-states.json` | 59 |
| `mdi-icons` | `dataset_mdi_icons` | `data/mdi-icons.json` | 7,462 |
| `emojis` | `dataset_emojis` | `data/emojis.json` | 515 |
| `mime-types` | `dataset_mime_types` | `data/mime-types.json` | 568 |
| `tz-zones` | `dataset_tz_zones` | `data/tz-zones.json` | 597 |
| `tz-countries` | `dataset_tz_countries` | `data/tz-countries.json` | 247 |

Every file is a JSON array of rows, one row per line, in the order an app should show
them.

## License

Work made for this repository (the curated emoji list, the scripts and the reference
file) is under the GNU General Public License, version 3: see [`LICENSE`](LICENSE). A
dataset taken from another source keeps that source's license. Each one is listed in
[`NOTICE.md`](NOTICE.md).

## How an app uses it

1. The app keeps its own short list of the datasets it has decided to store, and the
   commit of this repository it reads from.
2. When code asks for a dataset, the app looks in its database first.
3. If the collection is not there, the app downloads `datasets.json` at that commit,
   finds the dataset's file, downloads it, checks `sha256` and `rows`, creates the
   collection and inserts the rows.
4. It returns the rows from the database.

Read from a commit, not from a branch:

```
https://raw.githubusercontent.com/<owner>/common-datasets/<commit>/datasets.json
https://raw.githubusercontent.com/<owner>/common-datasets/<commit>/data/timezones.json
```

A commit never changes, so nothing pushed here later can reach an app's database until
that app is changed to read the newer commit.

## Change or add a dataset

1. Edit or add the file under `data/`. For a new one, add its entry to
   `scripts/build-reference.mjs`.
2. Run `npm run reference`. It rebuilds `datasets.json` and refuses a file an app could
   not import (not an array of objects, a duplicate key, a field named `_id`).
3. Commit the data file and `datasets.json` together.
4. In each app that should take the change, move its pinned commit forward.

`mdi-icons`, `tz-zones` and `tz-countries` are built from npm packages: `npm install`,
then `npm run update`.
