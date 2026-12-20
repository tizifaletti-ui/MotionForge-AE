/*
 * MotionForge Expressions 1.0.0
 * Read-only expression diagnostics for Adobe After Effects.
 * MIT License. See repository LICENSE.
 */
// CORE_START
var ExpressionAudit = (function () {
    var roots = ["ADBE Transform Group", "ADBE Text Properties", "ADBE Root Vectors Group",
        "ADBE Camera Options Group", "ADBE Light Options Group", "ADBE Material Options Group",
        "ADBE Audio Group", "ADBE Time Remapping"];
    function inspect(comps, options) {
        options = options || {};
        var result = {checked: 0, expressions: 0, findings: [], readFailures: 0};
        function record(c, l, path, kind, message) {
            result.findings.push({comp: c.name, layer: l.name, layerIndex: l.index,
                path: path, kind: kind, message: message});
        }
        function walk(p, c, l, path) {
            if (!p) return;
            try {
                result.checked++;
                if (p.canSetExpression && p.expression) {
                    result.expressions++;
                    if (!p.expressionEnabled) {
                        if (options.disabled) record(c, l, path, "DISABLED", "Expression is disabled.");
                    } else {
                        if (options.evaluate) {
                            try { p.valueAtTime(c.time, false); } catch (evaluationError) {
                                record(c, l, path, "EVALUATION", String(evaluationError));
                            }
                        }
                        var err = p.expressionError;
                        if (err) record(c, l, path, "ERROR", String(err));
                    }
                }
                var count = p.numProperties || 0;
                for (var j = 1; j <= count; j++) {
                    try {
                        var child = p.property(j);
                        if (child) walk(child, c, l, path + " / " + child.name);
                    } catch (childError) { result.readFailures++; }
                }
            } catch (readError) { result.readFailures++; }
        }
        for (var ci = 0; ci < comps.length; ci++) {
            var c = comps[ci];
            for (var li = 1; li <= c.numLayers; li++) {
                try {
                    var l = c.layer(li), seen = {}, j, p, key;
                    function root(prop) {
                        if (!prop) return;
                        key = "$" + (prop.matchName || prop.name);
                        if (seen[key]) return;
                        seen[key] = true;
                        walk(prop, c, l, prop.name);
                    }
                    for (j = 1; j <= l.numProperties; j++) {
                        try { root(l.property(j)); } catch (e) { result.readFailures++; }
                    }
                    // AE layers expose some named groups outside numProperties.
                    for (j = 0; j < roots.length; j++) {
                        try { p = l.property(roots[j]); if (p) root(p); }
                        catch (e2) { result.readFailures++; }
                    }
                } catch (layerError) { result.readFailures++; }
            }
        }
        return result;
    }
    function format(r) {
        var lines = ["MotionForge Expressions", "Properties inspected: " + r.checked,
            "Expressions found: " + r.expressions, "Unreadable properties: " + r.readFailures,
            "Findings: " + r.findings.length, ""];
        for (var i = 0; i < r.findings.length; i++) {
            var f = r.findings[i];
            lines.push("[" + f.kind + "] " + f.comp + " / " + f.layerIndex + ": " + f.layer);
            lines.push("  " + f.path + " — " + f.message);
            lines.push("");
        }
        if (!r.findings.length) lines.push("No findings in the inspected properties.");
        return lines.join("\n");
    }
    return {inspect: inspect, format: format};
}());
// CORE_END

(function () {
    if (!app.project) { alert("Open an After Effects project first."); return; }
    var win = new Window("dialog", "MotionForge Expressions");
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    var scope = win.add("dropdownlist", undefined, ["Active composition", "All compositions"]);
    scope.selection = 0;
    var disabled = win.add("checkbox", undefined, "Include disabled expressions");
    var evaluate = win.add("checkbox", undefined, "Evaluate at composition's current time");
    evaluate.value = true;
    var output = win.add("edittext", undefined, "", {multiline:true, scrolling:true, readonly:true});
    output.preferredSize = [680, 340];
    var buttons = win.add("group");
    var scan = buttons.add("button", undefined, "Scan");
    var save = buttons.add("button", undefined, "Save report");
    buttons.add("button", undefined, "Close", {name:"cancel"});
    save.enabled = false;
    var report = "";
    scan.onClick = function () {
        var comps = [], item, i;
        if (scope.selection.index === 0) {
            item = app.project.activeItem;
            if (!(item instanceof CompItem)) { alert("Select a composition first."); return; }
            comps.push(item);
        } else {
            for (i = 1; i <= app.project.numItems; i++) {
                item = app.project.item(i);
                if (item instanceof CompItem) comps.push(item);
            }
        }
        if (!comps.length) { alert("No compositions found."); return; }
        try {
            var r = ExpressionAudit.inspect(comps, {disabled:disabled.value, evaluate:evaluate.value});
            report = ExpressionAudit.format(r);
            output.text = report;
            save.enabled = true;
        } catch (e) { alert("Scan failed: " + String(e)); }
    };
    save.onClick = function () {
        var file = File.saveDialog("Save expression report", "*.txt");
        if (!file) return;
        file.encoding = "UTF-8";
        if (!file.open("w")) { alert("Could not open the selected file."); return; }
        try { file.write(report); } finally { file.close(); }
    };
    win.center(); win.show();
}());
