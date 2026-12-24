# Profile Signal

https://github.com/user-attachments/assets/0da99fbf-902d-44b6-aeb0-4055913c2f10

**[Watch the 8 second promo](./promo/promo.mp4)**

A local web app that rates the public presentation of a GitHub profile. The HTTP server, input validation and scoring rules are written in Anthropic's [Rattle](https://github.com/anthropics/rattle), using its Rust dialect (`main.rt`). HTML, CSS and browser JavaScript provide the UI and fetch public GitHub data. No AI calls, GitHub token, server-side GitHub requests or database.

> **Local research demo.** Rattle is an unmaintained, unaudited research preview. This build uses `--unproved`: no formal proof or security guarantee covers it. The server listens on `127.0.0.1` only, accepts a small subset of HTTP/1.1, and is not meant to sit behind a proxy or be exposed to other machines.

## Screenshots

![Profile Signal showing a fictional profile score of 71 out of 100 and its four scoring categories](./sample-score.png)

## Get it running

You need x86-64 Linux with AVX2, Bash, a Rattle compiler and its matching built standard library. Anthropic publishes [source bootstrap and library build instructions](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle#building-from-source). The official bootstrap can take four to six hours on the recommended hardware. No compiler, library or build output is vendored here.

Set the paths to **absolute** paths. `RATTLE_LIB` is a flat directory with `{core,os,access,heap,global,alloc,std}.rt*` (regular files or symlinks to the artifacts), as provided by e.g. [the unofficial rattleup package](https://github.com/mikamika06/rattleup/tree/main). With an upstream Bazel build, point the flat directory's symlinks at the corresponding `bazel-bin/library/<crate>/<crate>.rt*` files. Review and verify any prebuilt toolchain before running it. This project was tested with compiler revision `3237c1496bb7566637d2bacf51c67d8c984d4e56`; its prebuilt compiler matched the digest independently reported on [upstream issue #13](https://github.com/anthropics/rattle/issues/13).

```sh
export RATTLE_BIN=/absolute/path/to/bin/rattle
export RATTLE_LIB=/absolute/path/to/lib
bash build.sh
./build/profile-signal
```

Run those commands from the repository root. Open **http://127.0.0.1:4317/**. Choose **Try a sample score** to get an offline example (71/100), or enter a personal GitHub username to fetch live data. If GitHub rate-limits anonymous requests, the sample still works.

## What the score means

| Signal | Points |
| --- | ---: |
| Profile basics | 25: bio 10, display name 10, website field 5 |
| Original projects | 25: 5 each, up to five |
| Repository labels | 30: 4 per description and 2 per known licence, each capped at five |
| Recent pushes | 20: 5 each in the past 90 days, up to four |

The browser fetches the profile and the 20 most recently pushed, owned public repositories using the [GitHub REST API](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user), then excludes forks and archived or disabled repositories. It sends seven numerical counts or flags to the local scoring endpoint. This is a sample and a deliberately simple heuristic, not a rating of a person, their code, employability or private work. No leaderboard, followers, stars or commit-count incentives. The app keeps no lookup history; GitHub receives your browser's request, including the username you looked up.

## Tests

With the server running, execute `python3 test_http.py` from the repository root. It checks score boundaries and the sample score, invalid metrics, the loopback host check, routes and response headers.

## Architecture

```mermaid
flowchart TD
    A["Browser UI: app.js"] --> B["Fetch public GitHub profile and repo metadata"]
    B --> C["Summarise public signals in the browser"]
    A -->|"Use sample instead"| C
    C -->|"Scoring inputs only"| D["main.rt: score on the local Rattle server"]
    D --> E["Show score and breakdown in the browser"]
```

## Local setup

```mermaid
flowchart TD
    A["x86-64 Linux with AVX2"] --> B["Rattle compiler and matching standard library"]
    B --> C["Set RATTLE_BIN and RATTLE_LIB"]
    C --> D["bash build.sh"]
    D --> E["Run build/profile-signal on loopback only"]
    E --> F["Open localhost:4317 or run python3 test_http.py"]
```
