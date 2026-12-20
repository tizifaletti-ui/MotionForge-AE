# MotionForge AE · Verification report

21 December 2026 · [Hub 0.2 beta archive](MotionForgeHub-0.2-beta.zip) · Git blob `14e48ddc985b5e21a2d8d8c9ede088b5d0369ed0`

Five automated suites passed on a fresh extraction of the published Hub package and the standalone scripts from this repository. These checks cover specific behaviors. They do not measure adoption or guarantee compatibility with every After Effects installation.

| Suite | Verified behavior | Result |
| --- | --- | --- |
| [Audit](tests/core.test.cjs) | Missing footage, default names, empty compositions, invalid timing and unreadable layers | Pass |
| [Expressions](expressions/tests/core.test.cjs) | Enabled errors, optional disabled items, evaluation failures and repeated group references | Pass |
| Hub geometry and recording | Fit and fill for a portrait target, take ID guard, two samples written across four rig properties | Pass |
| Snapshot MCP | Initialization, tool list, UTF-8 snapshot with Cyrillic layer names and ping | Pass |
| Live MCP | Python stdio process and file exchange with simulated CEP. Read layers, deny writes by default, reject a changed comp ID and seek to frame 2 | Pass |

ZIP integrity, manifest XML parsing and JavaScript syntax checks for the panel, live bridge and host also passed. The [Actions history](https://github.com/tizifaletti-ui/MotionForge-AE/actions) tracks standalone tests and site deployments. The three Hub suites were run separately.

## Observations in After Effects

- The maintainer has used FlyCam 1.2 in After Effects. This is a first-party usage report.
- In a separate local bridge experiment, the host returned a 1920 × 1080 composition lasting five seconds. Camera creation succeeded and a subsequent composition read showed a 3D camera layer.
- An animation attempt returned `Invalid position or duration`. A successful retest remains unconfirmed. This experiment is separate from the public Hub 0.2 package.

## Reproduce from the repository root

Use Node.js and Python 3.9+ with `python3` on PATH. Extract into a fresh directory.

```sh
node tests/core.test.cjs
node expressions/tests/core.test.cjs
unzip -t MotionForgeHub-0.2-beta.zip
unzip MotionForgeHub-0.2-beta.zip
cd MotionForgeHub
node test.cjs
python3 test_mcp.py
node test_live.cjs
node --check panel.js
node --check live.js
node --check < jsx/host.jsx
python3 -c 'import xml.etree.ElementTree as ET; ET.parse("CSXS/manifest.xml")'
```

## Remaining host checks

Clean CEP installation, keyframe timing at 25 and 50 fps, parented camera behavior, real project rendering, all resize presets and live MCP timeout recovery still need verification inside AE. Please report the AE version, OS, expected result and reproduction steps without private project data.

