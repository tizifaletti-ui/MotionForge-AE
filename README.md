# MotionForge AE

[Website](https://tizifaletti-ui.github.io/MotionForge-AE/) · [Hub 0.2 beta](MotionForgeHub-0.2-beta.zip) · [Test results and reproduction steps](TESTING.md) · [Roadmap](ROADMAP.md)

Five automated suites passed on 21 December 2026. The report separates simulated tests from observations in After Effects and lists open checks.

## MotionForge Audit

A lightweight, read-only composition audit for Adobe After Effects. Check a single composition or an entire project before handoff.

## Features

- Detect missing footage and empty layer ranges.
- Flag default composition and layer names.
- Check composition dimensions, duration and frame rate.
- Save a UTF-8 text report.

## Install and run

Download `src/MotionForge_Audit.jsx`. In After Effects, choose **File > Scripts > Run Script File**, then select the file. Open a composition or choose **All compositions**, select checks and click **Run audit**. Save the report if needed.

The audit does not modify the project. Saving a report may require enabling **Allow Scripts to Write Files and Access Network** in After Effects scripting preferences. Enable it only if you trust the script.

## Development

The audit logic is isolated between the CORE_START and CORE_END comments. Run the core tests with Node.js 18 or newer:

```sh
node tests/core.test.cjs
```

Tests cover the logic with simulated composition objects. The ScriptUI interface and Adobe host integration require manual testing in After Effects.

## Contributing

Issues and pull requests are welcome. Include the After Effects version and steps to reproduce when reporting a problem.

## License

MIT. See LICENSE.

## Mia FlyCam WASD

A CEP panel for keyboard and mouse camera navigation in After Effects. Connect an existing camera, adjust movement and rotation, and insert keyframes.

- [Source and installation guide](flycam/README.md)
- [Download v1.2 ZIP](Mia_FlyCam_WASD_v1_2.zip)

## MotionForge Expressions

[Expression diagnostics](expressions/README.md) scans enabled expressions for errors and can list disabled expressions. [Run the JSX script](expressions/MotionForge_Expressions.jsx) from File > Scripts > Run Script File in After Effects.

