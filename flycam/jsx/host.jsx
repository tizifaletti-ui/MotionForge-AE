/* Mia FlyCam WASD v1.2 — AE 2025 ExtendScript host.
   Can create a new camera OR attach a non-destructive additive rig to an existing camera. */
var MiaFlyCam = (function () {
    var NAMES = { yaw: "MIA_FLY_YAW", pitch: "MIA_FLY_PITCH", roll: "MIA_FLY_ROLL", cam: "MIA_FLY_CAMERA" };

    function activeComp() {
        var c = app.project ? app.project.activeItem : null;
        if (!(c && c instanceof CompItem)) throw new Error("Открой композицию в After Effects.");
        return c;
    }
    function lookup(c, name) {
        for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name === name) return c.layer(i);
        return null;
    }
    function isCamera(l) {
        if (!l) return false;
        try { return !!l.property("ADBE Camera Options Group"); } catch (e) { return false; }
    }
    function prop(layer, matchName) {
        var t = layer.property("ADBE Transform Group");
        var p = t ? t.property(matchName) : null;
        if (!p) throw new Error("Не найдено свойство " + matchName + " у " + layer.name);
        return p;
    }
    function value(p, t) { return p.valueAtTime(t, false); }
    function applyValue(p, v, t) {
        if (p.numKeys > 0) p.setValueAtTime(t, v); else p.setValue(v);
    }
    function childCamera(c, parentLayer) {
        for (var i = 1; i <= c.numLayers; i++) {
            var l = c.layer(i);
            if (isCamera(l) && l.parent && l.parent.index === parentLayer.index) return l;
        }
        return null;
    }
    function getRig(c) {
        var a = lookup(c, NAMES.yaw), b = lookup(c, NAMES.pitch), d = lookup(c, NAMES.roll);
        if (!a || !b || !d) return null;
        if (!b.parent || b.parent.index !== a.index || !d.parent || d.parent.index !== b.index)
            throw new Error("Слои MIA_FLY найдены, но связи Parent изменены.");
        var e = childCamera(c, d);
        if (!e) throw new Error("FlyCam Rig найден, но к нему не подключена камера.");
        return { yaw:a, pitch:b, roll:d, cam:e };
    }
    function pose(c, r) {
        var t = c.time;
        var p = value(prop(r.yaw, "ADBE Position"), t);
        var yy = value(prop(r.yaw, "ADBE Rotate Y"), t);
        var xx = value(prop(r.pitch, "ADBE Rotate X"), t);
        var zz = value(prop(r.roll, "ADBE Rotate Z"), t);
        return "OK|" + [p[0],p[1],p[2],yy,xx,zz].join("|") + "|" + r.cam.name;
    }
    function newNull(c, name) {
        var l = c.layers.addNull();
        l.name = name; l.threeDLayer = true; l.startTime = 0; l.inPoint = 0; l.outPoint = c.duration;
        var t = l.property("ADBE Transform Group");
        t.property("ADBE Anchor Point").setValue([0,0,0]);
        t.property("ADBE Position").setValue([0,0,0]);
        t.property("ADBE Orientation").setValue([0,0,0]);
        t.property("ADBE Rotate X").setValue(0); t.property("ADBE Rotate Y").setValue(0); t.property("ADBE Rotate Z").setValue(0);
        return l;
    }
    function selectedOrActiveCamera(c) {
        var sel = c.selectedLayers;
        for (var i=0; i<sel.length; i++) if (isCamera(sel[i])) return sel[i];
        return c.activeCamera && isCamera(c.activeCamera) ? c.activeCamera : null;
    }
    function attachCameraInternal(c, cam) {
        if (!cam || !isCamera(cam)) throw new Error("Выдели существующий слой Camera в Timeline.");
        var existing = getRig(c);
        if (existing) {
            if (existing.cam.index === cam.index) return existing;
            throw new Error("В композиции уже есть FlyCam Rig для камеры «" + existing.cam.name + "». Сначала нажми Detach.");
        }

        var oldParent = cam.parent;
        var cp = value(prop(cam, "ADBE Position"), c.time);
        var y = newNull(c, NAMES.yaw), x = newNull(c, NAMES.pitch), z = newNull(c, NAMES.roll);

        // Put the rig into the same parent space as the camera. This keeps the pivot near the camera.
        if (oldParent) y.parent = oldParent;
        prop(y, "ADBE Position").setValue([cp[0],cp[1],cp[2]]);
        x.parent = y; z.parent = x;
        prop(x, "ADBE Position").setValue([0,0,0]);
        prop(z, "ADBE Position").setValue([0,0,0]);
        prop(y, "ADBE Rotate Y").setValue(0);
        prop(x, "ADBE Rotate X").setValue(0);
        prop(z, "ADBE Rotate Z").setValue(0);

        // Normal .parent assignment makes AE compensate transforms, so the camera should not jump.
        // Existing camera options, DOF, zoom, POI, keyframes and camera name stay untouched.
        cam.parent = z;
        return {yaw:y, pitch:x, roll:z, cam:cam};
    }

    function attachSelected() {
        try {
            var c = activeComp(), cam = selectedOrActiveCamera(c);
            if (!cam) throw new Error("Выдели свою камеру в Timeline и нажми «Подключить выбранную».");
            app.beginUndoGroup("Mia FlyCam: подключить существующую камеру");
            try { return pose(c, attachCameraInternal(c, cam)); }
            finally { app.endUndoGroup(); }
        } catch (e) { return "ERR|" + String(e.message || e); }
    }

    function createNew() {
        try {
            var c = activeComp(), existing = getRig(c);
            if (existing) return pose(c, existing);
            app.beginUndoGroup("Mia FlyCam: создать новую камеру");
            try {
                var cam = c.layers.addCamera(NAMES.cam, [c.width/2,c.height/2]);
                cam.startTime=0; cam.inPoint=0; cam.outPoint=c.duration;
                cam.moveToBeginning();
                return pose(c, attachCameraInternal(c, cam));
            } finally { app.endUndoGroup(); }
        } catch (e) { return "ERR|" + String(e.message || e); }
    }

    // Backward compatibility with v1.1 button/API.
    function create() { return createNew(); }

    function detach() {
        try {
            var c = activeComp(), r = getRig(c);
            if (!r) throw new Error("FlyCam Rig в этой композиции не найден.");
            app.beginUndoGroup("Mia FlyCam: отсоединить камеру");
            try {
                // yaw.parent is exactly the parent the camera had before attaching.
                var originalParent = r.yaw.parent;
                r.cam.parent = originalParent;
                // Remove from inner to outer. Camera remains in place due to AE parent compensation.
                r.roll.remove(); r.pitch.remove(); r.yaw.remove();
                return "OK|" + r.cam.name;
            } finally { app.endUndoGroup(); }
        } catch (e) { return "ERR|" + String(e.message || e); }
    }

    function read() {
        try { var c=activeComp(), r=getRig(c); if(!r) return "ERR|Контроллер не найден."; return pose(c,r); }
        catch(e){ return "ERR|"+String(e.message||e); }
    }
    function setPose(px,py,pz,yaw,pitch,roll) {
        try {
            var c=activeComp(), r=getRig(c); if(!r) throw new Error("Нет FlyCam Rig в активной композиции.");
            var vals=[px,py,pz,yaw,pitch,roll];
            for(var i=0;i<vals.length;i++) if(typeof vals[i]!=="number"||!isFinite(vals[i])||Math.abs(vals[i])>100000000) throw new Error("Некорректные координаты камеры.");
            var t=c.time;
            applyValue(prop(r.yaw,"ADBE Position"),[px,py,pz],t);
            applyValue(prop(r.yaw,"ADBE Rotate Y"),yaw,t);
            applyValue(prop(r.pitch,"ADBE Rotate X"),pitch,t);
            applyValue(prop(r.roll,"ADBE Rotate Z"),roll,t);
            return "OK";
        } catch(e){ return "ERR|"+String(e.message||e); }
    }
    function keyframe(px,py,pz,yaw,pitch,roll) {
        try {
            var c=activeComp(), r=getRig(c); if(!r) throw new Error("Нет FlyCam Rig в активной композиции.");
            var a=[px,py,pz,yaw,pitch,roll]; for(var i=0;i<a.length;i++) if(!isFinite(a[i])) throw new Error("Некорректные координаты.");
            app.beginUndoGroup("Mia FlyCam: ключ позиции и поворота");
            try {
                var t=c.time;
                prop(r.yaw,"ADBE Position").setValueAtTime(t,[px,py,pz]);
                prop(r.yaw,"ADBE Rotate Y").setValueAtTime(t,yaw);
                prop(r.pitch,"ADBE Rotate X").setValueAtTime(t,pitch);
                prop(r.roll,"ADBE Rotate Z").setValueAtTime(t,roll);
                return "OK|"+t;
            } finally { app.endUndoGroup(); }
        } catch(e){ return "ERR|"+String(e.message||e); }
    }
    function selectRig() {
        try {
            var c=activeComp(), r=getRig(c); if(!r) throw new Error("Нет FlyCam Rig.");
            app.beginUndoGroup("Mia FlyCam: выделить Rig");
            try {
                for(var i=1;i<=c.numLayers;i++) c.layer(i).selected=false;
                r.yaw.selected=true; r.pitch.selected=true; r.roll.selected=true; r.cam.selected=true;
            } finally { app.endUndoGroup(); }
            return "OK";
        } catch(e){ return "ERR|"+String(e.message||e); }
    }
    return {create:create, createNew:createNew, attachSelected:attachSelected, detach:detach, read:read, setPose:setPose, keyframe:keyframe, selectRig:selectRig};
}());
