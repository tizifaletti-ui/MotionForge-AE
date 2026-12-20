# MotionForge Expressions

Read-only expression diagnostics for After Effects. Scan the active composition or all compositions for expression errors and optionally disabled expressions.

## Run

In After Effects choose **File > Scripts > Run Script File** and select `MotionForge_Expressions.jsx`. Choose a scope, then click **Scan**. Save the report as UTF-8 text if needed. Saving may require enabling script file access in AE preferences.

The optional evaluation checks each enabled expression at its composition's current time. Errors that occur only at other frames may remain undetected. Large projects or expensive expressions can take time. The scan does not change expressions or project settings.

## Tests

Run `node tests/core.test.cjs` with Node.js 18 or newer. Tests use simulated AE properties. Host integration needs verification in After Effects.

## License

See the repository's MIT license.
