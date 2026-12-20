/*
 * MotionForge Audit 1.0.0
 * Copyright (c) 2026 MotionForge contributors. MIT License.
 * Run via File > Scripts > Run Script File in After Effects.
 */
// CORE_START
var MotionForgeCore = (function () {
    function inspect(comp, options) {
        options = options || {};
        var issues = [], i, layer, source;
        function add(level, code, message, index) {
            issues.push({level: level, code: code, message: message, layer: index || 0});
        }
        if (!comp) return issues;
        if (comp.width < 1 || comp.height < 1) add("error", "SIZE", "Invalid composition dimensions.");
        if (!(comp.duration > 0) || !(comp.frameRate > 0)) add("error", "TIMING", "Invalid duration or frame rate.");
        if (options.name && /^Comp \d+(?:\s*\d+)?$/i.test(comp.name)) add("warning", "NAME", "Give the composition a descriptive name.");
        if (!comp.numLayers) add("warning", "EMPTY", "Composition has no layers.");
        for (i = 1; i <= comp.numLayers; i++) {
            try {
                layer = comp.layer(i);
                if (options.names && /^(Shape Layer|Text|Adjustment Layer|Null Object|Solid|Layer)\s*\d*$/i.test(layer.name))
                    add("warning", "LAYER_NAME", "Consider renaming: " + layer.name, i);
                if (layer.inPoint >= layer.outPoint)
                    add("warning", "LAYER_RANGE", "Layer has an empty time range: " + layer.name, i);
                if (options.missing) {
                    source = layer.source;
                    if (source && source.footageMissing === true)
                        add("error", "MISSING", "Missing footage: " + layer.name, i);
                }
            } catch (e) {
                add("warning", "READ", "Could not inspect layer " + i + ": " + String(e), i);
            }
        }
        return issues;
    }
    function format(records) {
        var lines = ["MotionForge Audit", "=================", ""], i, j, r, issue;
        for (i = 0; i < records.length; i++) {
            r = records[i];
            lines.push(r.name + " | " + r.width + "x" + r.height + " | " + r.fps + " fps");
            if (!r.issues.length) lines.push("  OK");
            for (j = 0; j < r.issues.length; j++) {
                issue = r.issues[j];
                lines.push("  [" + issue.level.toUpperCase() + "] " + issue.code +
                    (issue.layer ? " (layer " + issue.layer + ")" : "") + ": " + issue.message);
            }
            lines.push("");
        }
        return lines.join("\n");
    }
    return {inspect: inspect, format: format};
}());
// CORE_END

(function () {
    if (!app.project) { alert("Open an After Effects project first."); return; }
    var win = new Window("dialog", "MotionForge Audit");
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    var scope = win.add("dropdownlist", undefined, ["Active composition", "All compositions"]);
    scope.selection = 0;
    var names = win.add("checkbox", undefined, "Check default layer names");
    var missing = win.add("checkbox", undefined, "Check missing footage");
    var compNames = win.add("checkbox", undefined, "Check default composition names");
    names.value = missing.value = compNames.value = true;
    var output = win.add("edittext", undefined, "", {multiline: true, scrolling: true, readonly: true});
    output.preferredSize = [640, 320];
    var buttons = win.add("group");
    var run = buttons.add("button", undefined, "Run audit");
    var save = buttons.add("button", undefined, "Save report");
    buttons.add("button", undefined, "Close", {name: "cancel"});
    save.enabled = false;
    var report = "";
    run.onClick = function () {
        var comps = [], records = [], i, item, options = {
            names: names.value, missing: missing.value, name: compNames.value
        };
        if (scope.selection.index === 0) {
            item = app.project.activeItem;
            if (!(item instanceof CompItem)) { alert("Select or open a composition first."); return; }
            comps.push(item);
        } else {
            for (i = 1; i <= app.project.numItems; i++) {
                item = app.project.item(i);
                if (item instanceof CompItem) comps.push(item);
            }
        }
        if (!comps.length) { alert("No compositions found."); return; }
        for (i = 0; i < comps.length; i++) {
            item = comps[i];
            records.push({name: item.name, width: item.width, height: item.height,
                fps: item.frameRate, issues: MotionForgeCore.inspect(item, options)});
        }
        report = MotionForgeCore.format(records);
        output.text = report;
        save.enabled = true;
    };
    save.onClick = function () {
        var file = File.saveDialog("Save audit report", "*.txt");
        if (!file) return;
        file.encoding = "UTF-8";
        if (!file.open("w")) { alert("Could not open the selected file."); return; }
        try { file.write(report); } finally { file.close(); }
    };
    win.center();
    win.show();
}());
