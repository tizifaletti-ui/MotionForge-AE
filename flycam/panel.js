/* Mia FlyCam panel. CEP browser JS; controls respond while panel has focus. */
(function () {
    "use strict";
    var $ = function (id) {return document.getElementById(id);};
    var cep = window.__adobe_cep__;
    var haveCEP = !!(cep && typeof cep.evalScript === "function");
    var ready = false, active = false, dragging = false, busy = false, dirty = false;
    var keys = {}, s = {x:0,y:0,z:0,yaw:0,pitch:0,roll:0};
    var lastFrame = 0, lastSend = 0, mouseX = 0, mouseY = 0;
    var pad = $("pad"), status = $("status");
    function msg(text, cls) {status.textContent=text;status.className="status "+(cls||"neutral");}
    function call(code, cb) {
        if (!haveCEP) {msg("Открой панель внутри After Effects, а не в браузере.","err");return;}
        cep.evalScript(code, function (out) {
            var r = String(out || "");
            if (r.indexOf("ERR|")===0 || r==="EvalScript error.") {
                ready = r.indexOf("ERR|")!==0 ? ready : false;
                msg(r.indexOf("ERR|")===0 ? r.substring(4) : "Ошибка связи с AE. Проверь установку панели.","err");
            }
            if (cb) cb(r);
        });
    }
    function setValues(str) {
        if (str.indexOf("OK|")!==0) return false;
        var a=str.split("|"); if(a.length<7) return false;
        var n=[];for(var i=1;i<=6;i++){n.push(Number(a[i]));if(!isFinite(n[i-1]))return false;}
        s={x:n[0],y:n[1],z:n[2],yaw:n[3],pitch:n[4],roll:n[5]};ready=true;dirty=false;updateReadout();return true;
    }
    function updateReadout(){
        $("yaw").textContent=s.yaw.toFixed(1)+"°";
        $("pitch").textContent=s.pitch.toFixed(1)+"°";
        $("roll").textContent=s.roll.toFixed(1)+"°";
        $("coords").textContent="X "+s.x.toFixed(1)+"   Y "+s.y.toFixed(1)+"   Z "+s.z.toFixed(1);
    }
    function releaseKeys(){keys={};dragging=false;pad.classList.remove("dragging");}
    function deactivate(){active=false;pad.classList.remove("active");releaseKeys();}
    function activate(){if(!ready){msg("Сначала создай контроллер камеры.","err");return;}active=true;pad.classList.add("active");pad.focus();msg("Управление активно. WASD, стрелки, Z/C и мышь.","ok");}
    $("attach").addEventListener("click",function(){deactivate();call("MiaFlyCam.attachSelected()",function(r){if(setValues(r)){var a=r.split("|");msg("Подключена камера «"+(a[7]||"Camera")+"». Её настройки сохранены.","ok");}});});
    $("create").addEventListener("click",function(){deactivate();call("MiaFlyCam.createNew()",function(r){if(setValues(r)){msg("Новая камера и FlyCam Rig готовы.","ok");}});});
    $("detach").addEventListener("click",function(){deactivate();call("MiaFlyCam.detach()",function(r){if(r.indexOf("OK|")===0){ready=false;msg("FlyCam снят с камеры «"+r.substring(3)+"». Камера сохранена.","ok");}});});
    $("sync").addEventListener("click",function(){deactivate();call("MiaFlyCam.read()",function(r){if(setValues(r))msg("Положение считано из AE на текущем кадре.","ok");});});
    $("selectRig").addEventListener("click",function(){call("MiaFlyCam.selectRig()",function(r){if(r==="OK")msg("Контроллер и камера выделены в Timeline.","ok");});});
    $("keyframe").addEventListener("click",function(){
        if(!ready){msg("Сначала создай камеру.","err");return;}
        if(busy){msg("Дождись завершения обновления камеры.","neutral");return;}
        // Always commit current pose before inserting keyframes.
        dirty=false;
        call("MiaFlyCam.keyframe("+args()+")",function(r){if(r.indexOf("OK|")===0)msg("Позиция и три поворота записаны на t="+Number(r.split("|")[1]).toFixed(2)+" c.","ok");});
    });
    $("zeroRoll").addEventListener("click",function(){if(!ready)return;s.roll=0;dirty=true;updateReadout();});
    var turnButtons=document.querySelectorAll("[data-turn]");
    for(var bi=0;bi<turnButtons.length;bi++) turnButtons[bi].addEventListener("click",function(){
        if(!ready)return;var p=this.getAttribute("data-turn").split(":");
        s[p[0]]+=Number(p[1]);if(p[0]==="pitch")s.pitch=clamp(s.pitch,-88,88);
        dirty=true;updateReadout();
    });
    ["move","turn","mouse"].forEach(function(id){$(id).addEventListener("input",function(){$(id+"Val").textContent=this.value;});});
    pad.addEventListener("click",function(){if(!active)activate();});
    pad.addEventListener("mousedown",function(e){
        if(e.button!==0)return;if(!ready)return;activate();dragging=true;mouseX=e.clientX;mouseY=e.clientY;pad.classList.add("dragging");e.preventDefault();
    });
    window.addEventListener("mouseup",function(){dragging=false;pad.classList.remove("dragging");});
    window.addEventListener("mousemove",function(e){
        if(!dragging||!ready)return;
        var dx=e.clientX-mouseX,dy=e.clientY-mouseY;mouseX=e.clientX;mouseY=e.clientY;
        var sens=Number($("mouse").value);
        s.yaw+=dx*sens;s.pitch=clamp(s.pitch-dy*sens,-88,88);
        dirty=true;updateReadout();
    });
    window.addEventListener("keydown",function(e){
        if(e.code==="Escape"){deactivate();msg("Управление приостановлено.","neutral");return;}
        if(!active||!ready)return;
        var allowed={KeyW:1,KeyA:1,KeyS:1,KeyD:1,KeyQ:1,KeyE:1,ArrowLeft:1,ArrowRight:1,ArrowUp:1,ArrowDown:1,KeyZ:1,KeyC:1,ShiftLeft:1,ShiftRight:1};
        if(allowed[e.code]){keys[e.code]=true;e.preventDefault();}
    });
    window.addEventListener("keyup",function(e){if(keys[e.code]){delete keys[e.code];e.preventDefault();}});
    window.addEventListener("blur",function(){deactivate();});
    document.addEventListener("visibilitychange",function(){if(document.hidden)deactivate();});
    function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
    function args(){return [s.x,s.y,s.z,s.yaw,s.pitch,s.roll].map(function(n){return (Math.round(n*10000)/10000).toString();}).join(",");}
    function fly(dt){
        if(!active||!ready)return;
        var fw=(keys.KeyW?1:0)-(keys.KeyS?1:0), rt=(keys.KeyD?1:0)-(keys.KeyA?1:0), up=(keys.KeyE?1:0)-(keys.KeyQ?1:0);
        var yaw=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
        var pitch=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
        var roll=(keys.KeyC?1:0)-(keys.KeyZ?1:0);
        var rate=Number($("turn").value)*dt;
        if(yaw||pitch||roll){s.yaw+=yaw*rate;s.pitch=clamp(s.pitch+pitch*rate,-88,88);s.roll+=roll*rate;dirty=true;}
        if(fw||rt||up){
            var d=Math.sqrt(fw*fw+rt*rt+up*up);fw/=d;rt/=d;up/=d;
            var y=s.yaw*Math.PI/180,p=s.pitch*Math.PI/180,r=s.roll*Math.PI/180;
            var cy=Math.cos(y),sy=Math.sin(y),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r);
            // Yaw(Y) * Pitch(X) * Roll(Z), matching the Null parent hierarchy.
            var right=[cy*cr+sy*sp*sr,cp*sr,-sy*cr+cy*sp*sr];
            var upper=[-cy*sr+sy*sp*cr,cp*cr,sy*sr+cy*sp*cr];
            var front=[sy*cp,-sp,cy*cp];
            var speed=Number($("move").value)*(keys.ShiftLeft||keys.ShiftRight?3:1)*dt;
            s.x+=(right[0]*rt+upper[0]*up+front[0]*fw)*speed;
            s.y+=(right[1]*rt+upper[1]*up+front[1]*fw)*speed;
            s.z+=(right[2]*rt+upper[2]*up+front[2]*fw)*speed;
            dirty=true;
        }
        if(dirty)updateReadout();
    }
    function frame(timestamp){
        if(!lastFrame)lastFrame=timestamp;
        var dt=clamp((timestamp-lastFrame)/1000,0,0.06);lastFrame=timestamp;
        fly(dt);
        if(ready&&dirty&&!busy&&timestamp-lastSend>95){
            lastSend=timestamp;busy=true;dirty=false;
            call("MiaFlyCam.setPose("+args()+")",function(r){
                busy=false;if(r!=="OK"&&r.indexOf("ERR|")!==0){msg("AE не подтвердил обновление камеры: "+r,"err");deactivate();}
            });
        }
        window.requestAnimationFrame(frame);
    }
    if(!haveCEP)msg("Эта страница работает как CEP-панель внутри AE.","err");
    else call("MiaFlyCam.read()",function(r){if(setValues(r))msg("Контроллер найден. Кликни по полю, чтобы летать.","ok");else msg("Выдели свою Camera и нажми «Подключить выбранную камеру».","neutral");});
    window.requestAnimationFrame(frame);
}());
