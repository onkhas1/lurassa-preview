// Корзина ресторана ЛЮРАССА: блюда из меню + свои позиции (коробка конфет, сертификат, стейк с прожаркой),
// подсказка «Случился роман».
(function () {
  "use strict";

  var PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';

  // ---------- catalog ----------
  var byId = {};
  (window.MENU || []).forEach(function (cat) {
    cat.items.forEach(function (it, i) {
      var id = cat.id + "-" + i;
      byId[id] = { id: id, name: it[0], w: it[1], price: it[2], pic: it[3] || null, details: it[4], cat: cat.title };
    });
  });

  // steaks ask for doneness (temperatures from the restaurant's printed menu)
  var STEAKS = { "goryachee-3": true };
  var DONENESS = [
    ["rare", "Rare", "51–55 °C"], ["medium rare", "Medium rare", "55–60 °C"], ["medium", "Medium", "57–66 °C"],
    ["medium well", "Medium well", "63–69 °C"], ["well done", "Well done", "71–80 °C"]
  ];

  // ---------- state ----------
  var KEY = "lurassa-cart", XKEY = "lurassa-extra";
  var cart = {}, extra = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
  try { extra = JSON.parse(localStorage.getItem(XKEY) || "{}") || {}; } catch (e) { extra = {}; }
  Object.keys(extra).forEach(function (k) {
    var x = extra[k];
    if (x && typeof x.name === "string" && x.price > 0) byId[k] = { id: k, name: x.name, w: String(x.w || ""), price: +x.price, custom: true };
  });
  Object.keys(cart).forEach(function (id) {
    var q = parseInt(cart[id], 10);
    if (!byId[id] || !(q > 0)) delete cart[id]; else cart[id] = Math.min(q, 99);
  });
  function save() {
    var keep = {};
    Object.keys(cart).forEach(function (k) { if (byId[k] && byId[k].custom) keep[k] = { name: byId[k].name, w: byId[k].w, price: byId[k].price }; });
    try { localStorage.setItem(KEY, JSON.stringify(cart)); localStorage.setItem(XKEY, JSON.stringify(keep)); } catch (e) {}
  }

  function count() { return Object.keys(cart).reduce(function (s, id) { return s + cart[id]; }, 0); }
  function sum() { return Object.keys(cart).reduce(function (s, id) { return s + cart[id] * byId[id].price; }, 0); }
  function rub(n) { return n.toLocaleString("ru-RU") + " ₽"; }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function setQty(id, q) { if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 99); save(); render(); }

  // public API for page widgets (candy box, certificate)
  window.LCart = {
    addCustom: function (key, info) {
      byId[key] = { id: key, name: info.name, w: info.w || "", price: info.price, custom: true };
      setQty(key, (cart[key] || 0) + 1);
      toast("Добавлено в корзину", esc(info.name));
    },
    open: function () { openDrawer(); },
    get: function (id) { return byId[id]; },
    rub: rub
  };

  // ---------- rendering ----------
  var drawer = document.querySelector(".drawer");
  var bar = document.querySelector(".cartbar");

  function render() {
    var n = count();
    document.querySelectorAll(".cart-btn__n").forEach(function (el) { el.textContent = n ? n : ""; });
    if (bar) {
      bar.classList.toggle("is-on", n > 0);
      bar.querySelector(".cartbar__sum").innerHTML = rub(sum()) + "<small>" + n + " " + plural(n, "позиция", "позиции", "позиций") + "</small>";
    }
    document.querySelectorAll("[data-slot]").forEach(function (slot) {
      var el = slot.querySelector("[data-add]");
      if (!el) return;
      var id = el.getAttribute("data-add");
      if (STEAKS[id]) return; // steaks always open the doneness picker
      var q = cart[id] || 0;
      if (q > 0 && slot.getAttribute("data-mode") !== "qty") { slot.setAttribute("data-mode", "qty"); slot.innerHTML = qtyHtml(id, q); }
      else if (q > 0) { slot.querySelector(".qty span").textContent = q; }
      else if (slot.getAttribute("data-mode") === "qty") { slot.setAttribute("data-mode", "add"); slot.innerHTML = addHtml(id); }
    });
    renderDrawer();
  }

  function addHtml(id) { return '<button class="add" type="button" data-add="' + id + '" aria-label="Добавить: ' + esc(byId[id].name) + '">' + PLUS + "</button>"; }
  function qtyHtml(id, q) {
    var d = byId[id];
    return '<div class="qty" data-add="' + id + '"><button type="button" data-dec="' + id + '" aria-label="Убрать одну: ' + esc(d.name) + '">−</button><span aria-live="polite">' + q + '</span><button type="button" data-inc="' + id + '" aria-label="Добавить ещё: ' + esc(d.name) + '">+</button></div>';
  }

  function renderDrawer() {
    if (!drawer) return;
    var body = drawer.querySelector(".drawer__body");
    var focused = document.activeElement;
    var keyboardButton = body.contains(focused) && focused.matches(".qty button:focus-visible") ? focused : null;
    var ids = Object.keys(cart);
    if (!ids.length) {
      body.innerHTML = '<div class="empty"><b>Корзина пуста</b>Добавьте блюда из меню, и они появятся здесь.</div>';
      drawer.classList.remove("is-checkout");
    } else {
      body.innerHTML = ids.map(function (id) {
        var d = byId[id];
        return '<div class="line"><div><div class="line__name">' + esc(d.name) + '</div><div class="line__meta">' + (d.w ? esc(d.w) + " · " : "") + rub(d.price) + "</div></div>" +
          '<div class="price">' + rub(d.price * cart[id]) + "</div>" + qtyHtml(id, cart[id]) + "</div>";
      }).join("");
    }
    if (keyboardButton) {
      var attribute = keyboardButton.hasAttribute("data-inc") ? "data-inc" : "data-dec";
      var key = keyboardButton.getAttribute(attribute);
      var replacement = Array.from(body.querySelectorAll("[" + attribute + "]")).find(function (button) {
        return button.getAttribute(attribute) === key;
      });
      (replacement || body.querySelector(".qty button") || drawer.querySelector(".x")).focus();
    }
    drawer.querySelector(".total span:last-child").textContent = rub(sum());
    drawer.querySelectorAll(".to-checkout, .checkout-submit").forEach(function (b) { b.disabled = !ids.length; });
  }

  var toastEl = null, toastT = 0;
  function toast(title, html) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = "<b>" + title + "</b><p>" + html + "</p>";
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 900);
  }

  // ---------- doneness picker ----------
  var picker = null;
  function pickDoneness(id, btn) {
    if (!picker) {
      picker = document.createElement("div");
      picker.className = "pick"; picker.hidden = true;
      picker.setAttribute("role", "dialog"); picker.setAttribute("aria-modal", "true"); picker.setAttribute("aria-label", "Прожарка стейка");
      picker.innerHTML = '<div class="pick__box"><div class="pick__head"><b>Какая прожарка?</b><button class="pick__x" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button></div><div class="pick__list"></div><p class="pick__note">Температура внутри стейка, как в меню ресторана.</p></div>';
      document.body.appendChild(picker);
      picker.querySelector(".pick__x").addEventListener("click", closePick);
      picker.addEventListener("click", function (e) { if (e.target === picker) closePick(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !picker.hidden) closePick(); });
    }
    var base = byId[id];
    picker.querySelector(".pick__list").innerHTML = DONENESS.map(function (d, i) {
      return '<button type="button" class="pick__opt" data-d="' + i + '"><span>' + d[1] + "</span><small>" + d[2] + "</small></button>";
    }).join("");
    picker.querySelectorAll(".pick__opt").forEach(function (o) {
      o.addEventListener("click", function () {
        var d = DONENESS[+o.getAttribute("data-d")], key = id + "~" + d[0];
        byId[key] = { id: key, name: base.name + " · " + d[1], w: base.w, price: base.price, custom: true };
        setQty(key, (cart[key] || 0) + 1);
        closePick();
        toast("Добавлено в корзину", esc(byId[key].name));
      });
    });
    picker.hidden = false; picker._opener = btn;
    picker.querySelector(".pick__opt").focus();
  }
  function closePick() { picker.hidden = true; if (picker._opener) picker._opener.focus(); }

  // ---------- events ----------
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a");
    if (!t) return;
    var id;
    if (pendingOrder && (t.hasAttribute("data-add") || t.hasAttribute("data-inc") || t.hasAttribute("data-dec"))) return;
    if ((id = t.getAttribute("data-add")) && (t.classList.contains("add") || t.classList.contains("add-wide"))) {
      if (STEAKS[id]) { pickDoneness(id, t); return; }
      setQty(id, (cart[id] || 0) + 1);
      toast("Добавлено в корзину", esc(byId[id].name));
    } else if ((id = t.getAttribute("data-inc"))) { setQty(id, (cart[id] || 0) + 1); }
    else if ((id = t.getAttribute("data-dec"))) { setQty(id, (cart[id] || 0) - 1); }
    else if (t.hasAttribute("data-open-cart")) { e.preventDefault(); openDrawer(); }
    else if (t.hasAttribute("data-close-cart")) { closeDrawer(); }
    else if (t.classList.contains("to-checkout")) {
      drawer.classList.add("is-checkout"); drawer.querySelector("#cart-title").textContent = "Контакты и время";
      drawer.querySelector(".drawer__scroll").scrollTop = 0;
      drawer.querySelector(".checkout input").focus();
    } else if (t.classList.contains("checkout-back")) {
      drawer.classList.remove("is-checkout"); drawer.querySelector("#cart-title").textContent = "Ваш заказ";
      drawer.querySelector(".drawer__scroll").scrollTop = 0; drawer.querySelector(".to-checkout").focus();
    }
  });

  var lastFocus = null;
  function openDrawer() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.remove("has-receipt", "is-checkout");
    drawer.querySelector("#cart-title").textContent = "Ваш заказ";
    drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    renderDrawer();
    drawer.querySelector(".x").focus();
  }
  function closeDrawer() {
    if (choices) choices.forEach(function (choice) { choice.close(); });
    drawer.classList.remove("is-open", "is-checkout"); drawer.setAttribute("aria-hidden", "true");
    drawer.querySelector(".checkout").style.display = ""; drawer.querySelector(".checkout-ok").hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer && drawer.classList.contains("is-open")) closeDrawer(); });
  if (drawer) {
    drawer.querySelector(".drawer__bg").addEventListener("click", closeDrawer);
    var co = drawer.querySelector(".checkout");
    var dateSelect = co.elements.pickup_date, timeSelect = co.elements.pickup_clock;
    var choices = [];
    function localDate() { return new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Barnaul", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date()); }
    function setupPickupDates() {
      var old = dateSelect.value, today = localDate();
      dateSelect.replaceChildren();
      for (var day = 0; day < 14; day++) {
        var date = new Date(today + "T12:00:00+07:00"); date.setUTCDate(date.getUTCDate() + day);
        var value = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Barnaul", year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
        var label = new Intl.DateTimeFormat("ru-RU", {timeZone:"Asia/Barnaul", day:"numeric",month:"long"}).format(date);
        dateSelect.add(new Option((day===0 ? "Сегодня, " : day===1 ? "Завтра, " : "") + label, value));
      }
      if (Array.from(dateSelect.options).some(function (option) { return option.value===old; })) dateSelect.value=old;
      syncPickupTime();
    }
    for (var minute=11*60; minute<24*60; minute++) {
      var clock = String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
      timeSelect.add(new Option(clock,clock));
    }
    function syncPickupTime() {
      Array.from(timeSelect.options).forEach(function (option) {
        if (option.value) option.disabled = new Date(dateSelect.value+"T"+option.value+":00+07:00").getTime() <= Date.now();
      });
      if (timeSelect.selectedOptions[0] && timeSelect.selectedOptions[0].disabled) timeSelect.value="";
      co.elements.pickup_time.value = timeSelect.value ? dateSelect.value+"T"+timeSelect.value : "";
      choices.forEach(function (choice) { choice.refresh(); });
    }
    dateSelect.addEventListener("change",syncPickupTime);timeSelect.addEventListener("change",syncPickupTime);
    setupPickupDates();
    function makeChoice(select) {
      var field=select.closest(".field"), label=field.querySelector("label"), isTime=select===timeSelect;
      var trigger=document.createElement("button"), panel=document.createElement("div"), key=select.id+"-choices", resetWheels=null;
      label.id=select.id+"-label";
      trigger.type="button";trigger.className="choice-trigger";trigger.id=select.id+"-trigger";
      trigger.setAttribute("role","combobox");trigger.setAttribute("aria-haspopup",isTime ? "dialog" : "listbox");trigger.setAttribute("aria-expanded","false");
      trigger.setAttribute("aria-controls",key);trigger.setAttribute("aria-labelledby",label.id+" "+trigger.id);
      panel.id=key;panel.className="choice-panel"+(isTime ? " choice-panel--clock" : "");panel.hidden=true;
      panel.setAttribute("role",isTime ? "dialog" : "listbox");panel.setAttribute("aria-labelledby",label.id);
      select.classList.add("choice-native");select.tabIndex=-1;select.setAttribute("aria-hidden","true");
      field.append(trigger);document.body.append(panel);
      function close() { panel.hidden=true;trigger.setAttribute("aria-expanded","false"); }
      function position() {
        if(panel.hidden)return;
        var rect=trigger.getBoundingClientRect(),width=Math.min(Math.max(isTime ? 260 : 240,rect.width),document.documentElement.clientWidth-24);
        var head=drawer.querySelector(".drawer__head").getBoundingClientRect(),foot=drawer.querySelector(".drawer__foot").getBoundingClientRect();
        var above=Math.max(0,rect.top-head.bottom-12),below=Math.max(0,Math.min(innerHeight-12,foot.top-8)-rect.bottom-6);
        panel.style.width=width+"px";panel.style.maxHeight="280px";
        var desired=Math.min(panel.scrollHeight,280),up=below<desired && above>below;
        var height=Math.min(desired,Math.max(100,up ? above : below));
        panel.style.maxHeight=height+"px";
        panel.style.left=Math.max(12,Math.min(rect.left,document.documentElement.clientWidth-width-12))+"px";
        panel.style.top=(up ? Math.max(head.bottom+6,rect.top-height-6) : rect.bottom+6)+"px";
      }
      function open() {
        choices.forEach(function (choice) {choice.close();});
        if(select===dateSelect || isTime)syncPickupTime();
        panel.hidden=false;trigger.setAttribute("aria-expanded","true");position();if(resetWheels)resetWheels();
      }
      function setValue(value) { select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));refresh();close();trigger.focus(); }
      function refresh() {
        trigger.textContent=select.selectedOptions[0] ? select.selectedOptions[0].textContent : "Выберите";
        trigger.classList.toggle("is-placeholder",!select.value);panel.replaceChildren();resetWheels=null;
        var available=Array.from(select.options).filter(function(option){return option.value && !option.disabled;});
        if(isTime && available.length) {
          var initial=select.value || available[0].value;
          var heading=document.createElement("p");heading.className="clock-title";heading.textContent="Время самовывоза";
          var columns=document.createElement("div");columns.className="clock-columns";
          var availableHours=Array.from(new Set(available.map(function(option){return option.value.slice(0,2);}))), hour=initial.slice(0,2),minute=initial.slice(3);
          var minuteWheel;
          function makeWheel(title,values,selected,onChange){
            var unit=document.createElement("div"),caption=document.createElement("p"),wheel=document.createElement("div");
            unit.className="clock-unit";caption.className="clock-caption";caption.textContent=title;
            wheel.className="clock-wheel";wheel.tabIndex=0;wheel.setAttribute("role","listbox");wheel.setAttribute("aria-label",title);
            var current=selected,entries=values.slice(),row=44;
            function mark(value){current=value;Array.from(wheel.children).forEach(function(option){option.setAttribute("aria-selected",String(option.dataset.value===value));});wheel.setAttribute("aria-activedescendant",key+"-"+(title==="Часы"?"hour":"minute")+"-"+value);}
            function align(){wheel.scrollTop=Math.max(0,entries.indexOf(current))*row;}
            function fill(next,value){
              entries=next.slice();current=entries.includes(value)?value:entries[0];wheel.replaceChildren();
              entries.forEach(function(value){var option=document.createElement("div");option.className="clock-wheel__option";option.setAttribute("role","option");option.dataset.value=value;option.id=key+"-"+(title==="Часы"?"hour":"minute")+"-"+value;option.textContent=value;
                option.addEventListener("click",function(){wheel.scrollTo({top:entries.indexOf(value)*row,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});wheel.append(option);});
              mark(current);align();
            }
            wheel.addEventListener("scroll",function(){var value=entries[Math.max(0,Math.min(entries.length-1,Math.round(wheel.scrollTop/row)))];if(value && value!==current){mark(value);onChange(value);}},{passive:true});
            wheel.addEventListener("keydown",function(event){
              var index=entries.indexOf(current),next=index;
              if(event.key==="ArrowDown")next=index+1;else if(event.key==="ArrowUp")next=index-1;else if(event.key==="Home")next=0;else if(event.key==="End")next=entries.length-1;else return;
              event.preventDefault();var value=entries[Math.max(0,Math.min(entries.length-1,next))];mark(value);align();onChange(value);
            });
            fill(values,selected);unit.append(caption,wheel);columns.append(unit);
            return {fill:fill,align:align,value:function(){return current;},element:wheel};
          }
          function minutesFor(value){return available.filter(function(option){return option.value.slice(0,2)===value;}).map(function(option){return option.value.slice(3);});}
          var hourWheel=makeWheel("Часы",availableHours,hour,function(value){hour=value;if(minuteWheel){minuteWheel.fill(minutesFor(hour),minute);minute=minuteWheel.value();}});
          minuteWheel=makeWheel("Минуты",minutesFor(hour),minute,function(value){minute=value;});
          resetWheels=function(){hourWheel.align();minuteWheel.align();};
          var error=document.createElement("p");error.className="clock-error";error.hidden=true;error.setAttribute("role","alert");
          var apply=document.createElement("button");apply.type="button";apply.className="btn clock-apply";apply.textContent="Выбрать время";
          apply.addEventListener("click",function(){
            var value=hourWheel.value()+":"+minuteWheel.value();
            if(new Date(dateSelect.value+"T"+value+":00+07:00").getTime()<=Date.now()){error.textContent="Это время уже прошло. Выберите более позднее.";error.hidden=false;position();return;}
            setValue(value);
          });
          panel.append(heading,columns,error,apply);
        } else if(!isTime) {
          available.forEach(function(option){
            var button=document.createElement("button");button.type="button";button.className="choice-option";button.setAttribute("role","option");button.setAttribute("aria-selected",String(option.value===select.value));button.textContent=option.textContent;
            button.addEventListener("click",function(){setValue(option.value);});panel.append(button);
          });
        }
        if(!panel.childElementCount){var message=document.createElement("p");message.className="choice-empty";message.textContent="На сегодня время закончилось. Выберите другую дату.";panel.append(message);}
        position();
      }
      trigger.addEventListener("click",function(){if(panel.hidden)open();else close();});
      trigger.addEventListener("keydown",function(event){
        if(event.key==="Escape" && !panel.hidden){event.preventDefault();event.stopPropagation();close();}
        if(event.key==="ArrowDown" || event.key==="ArrowUp"){event.preventDefault();open();var options=panel.querySelectorAll(isTime ? ".clock-wheel" : "button");if(options.length)options[event.key==="ArrowUp" ? options.length-1 : 0].focus();}
      });
      panel.addEventListener("keydown",function(event){
        if(event.key==="Escape"){event.preventDefault();event.stopPropagation();close();trigger.focus();return;}
        if(isTime)return;
        var options=Array.from(panel.querySelectorAll("button")),current=options.indexOf(document.activeElement);
        if(event.key==="ArrowDown" || event.key==="ArrowUp"){event.preventDefault();if(options.length)options[(current+(event.key==="ArrowDown" ? 1 : -1)+options.length)%options.length].focus();}
        if(event.key==="Home" || event.key==="End"){event.preventDefault();if(options.length)options[event.key==="Home" ? 0 : options.length-1].focus();}
      });
      function inside(target){return !!target && (field.contains(target) || panel.contains(target));}
      field.addEventListener("focusout",function(event){if(!inside(event.relatedTarget))close();});
      panel.addEventListener("focusout",function(event){if(!inside(event.relatedTarget))close();});
      document.addEventListener("pointerdown",function(event){if(!inside(event.target))close();});
      drawer.querySelector(".drawer__scroll").addEventListener("scroll",position,{passive:true});window.addEventListener("resize",position);
      select.addEventListener("invalid",function(event){event.preventDefault();open();trigger.focus();});select.addEventListener("change",refresh);
      label.addEventListener("click",function(event){event.preventDefault();trigger.focus();});
      var widget={close:close,refresh:refresh};choices.push(widget);refresh();
    }
    [co.elements.contact_method,dateSelect,timeSelect].forEach(makeChoice);
    co.addEventListener("reset",function () { choices.forEach(function (choice) {choice.close();}); });
    var phoneInput = co.elements.phone;
    function formatPhone() {
      var raw = phoneInput.value, digits = raw.replace(/\D/g, "");
      if (!digits) { phoneInput.value = ""; return; }
      var hasPrefix = /^\s*\+7/.test(raw) || (/^[78]/.test(digits) && digits.length <= 11);
      if (hasPrefix) digits = digits.slice(1);
      var national = digits.slice(0, 10);
      var formatted = "+7 " + national.slice(0, 3);
      if (national.length > 3) formatted += " " + national.slice(3, 6);
      if (national.length > 6) formatted += "-" + national.slice(6, 8);
      if (national.length > 8) formatted += "-" + national.slice(8, 10);
      var before = raw.slice(0, phoneInput.selectionStart == null ? raw.length : phoneInput.selectionStart).replace(/\D/g, "").length;
      if (hasPrefix) before = Math.max(0, before - 1);
      phoneInput.value = formatted;
      var target = 3, seen = 0;
      while (target < formatted.length && seen < before) { if (/\d/.test(formatted[target])) seen++; target++; }
      if (document.activeElement === phoneInput) phoneInput.setSelectionRange(target, target);
    }
    phoneInput.addEventListener("beforeinput", function(event) {
      if (event.inputType==="insertText" && /^[78]$/.test(event.data || "") && /^\+7\s*$/.test(phoneInput.value)) {
        event.preventDefault();phoneInput.value="+7 ";phoneInput.setSelectionRange(3,3);
      }
    });
    phoneInput.addEventListener("paste", function(event) {
      var text=event.clipboardData && event.clipboardData.getData("text"),digits=(text || "").replace(/\D/g, "");
      if (digits.length===10 || (digits.length===11 && /^[78]/.test(digits))) {
        event.preventDefault();phoneInput.value=text;phoneInput.setSelectionRange(text.length,text.length);formatPhone();phoneInput.setSelectionRange(phoneInput.value.length,phoneInput.value.length);
      }
    });
    phoneInput.addEventListener("input", formatPhone);
    phoneInput.addEventListener("blur", formatPhone);
    co.addEventListener("change", function (event) {
      if (event.target.name === "contact_method") co.querySelector(".contact-handle").hidden = co.elements.contact_method.value !== "telegram";
    });
    var requestKey = null, requestBody = null, pendingOrder = false;
    co.addEventListener("submit", async function (e) {
      e.preventDefault();
      syncPickupTime();
      if (pendingOrder || !co.reportValidity()) return;
      if (!document.body.hasAttribute("data-local-pickup") && !document.body.hasAttribute("data-pickup-preview")) {
        co.style.display = "none"; drawer.querySelector(".checkout-ok").hidden = false;
        return;
      }
      var error = co.querySelector(".checkout-error"), submit = drawer.querySelector(".checkout-submit");
      var phone = co.elements.phone.value.replace(/\D/g, "");
      if (phone.length !== 11 || !/^[78]/.test(phone)) {
        error.textContent = "Укажите российский номер телефона из 11 цифр."; error.hidden = false; return;
      }
      var payload = {name: co.elements.name.value.trim(), phone: phone, pickup_time: co.elements.pickup_time.value,
        comment: co.elements.comment.value.trim(), contact_method: co.elements.contact_method.value,
        contact_handle: co.elements.contact_method.value === "telegram" ? co.elements.contact_handle.value.trim() : "", personal_consent: co.elements.personal_consent.checked,
        items: Object.keys(cart).map(function (id) { return {id: id, quantity: cart[id]}; })};
      if (!payload.name || !payload.items.length) {
        error.textContent = "Укажите имя и добавьте блюда в корзину."; error.hidden = false; return;
      }
      var desiredTime = new Date(payload.pickup_time + ":00+07:00").getTime();
      if (!Number.isFinite(desiredTime) || desiredTime <= Date.now() || desiredTime > Date.now() + 14 * 86400000) {
        error.textContent = "Выберите будущее время в пределах 14 дней. Время подтвердит менеджер."; error.hidden = false; return;
      }
      if (Number(payload.pickup_time.slice(11,13)) < 11) { error.textContent="Самовывоз доступен с 11:00 до 24:00."; error.hidden=false; return; }
      var serialized = JSON.stringify(payload);
      if (serialized !== requestBody) { requestKey = crypto.randomUUID(); requestBody = serialized; }
      pendingOrder = true; submit.disabled = true; submit.textContent = "Отправляем…"; error.hidden = true;
      var controller = new AbortController(), timer = setTimeout(function () { controller.abort(); }, 15000);
      try {
        var isPreview = document.body.hasAttribute("data-pickup-preview");
        var emailPreview = "";
        var result;
        if (isPreview) {
          result = {order_id: "PREVIEW-" + requestKey.slice(0, 8).toUpperCase()};
          emailPreview = "Самовывоз · заявка " + result.order_id + "\n\n" +
            "Имя: " + payload.name + "\nТелефон: +" + phone + "\nСвязь: " + ({whatsapp: "WhatsApp", max: "MAX", telegram: "Telegram"}[payload.contact_method] || "Не указано") + (payload.contact_handle ? " " + payload.contact_handle : "") + "\nЖелаемое время: " + payload.pickup_time.replace("T", " ") + " (Барнаул)\n\n" +
            payload.items.map(function (line) { var dish = byId[line.id]; return dish.name + " × " + line.quantity + " — " + rub(dish.price * line.quantity) + (dish.w ? " (" + dish.w + ")" : ""); }).join("\n") +
            "\n\nПредварительно: " + rub(sum()) + "\nИтоговую стоимость, наличие и время подтверждает менеджер." +
            (payload.comment ? "\nКомментарий: " + payload.comment : "");
        } else {
          var response = await fetch("/api/pickup", {method: "POST", headers: {"Content-Type": "application/json", "Idempotency-Key": requestKey}, body: serialized, signal: controller.signal});
          result = await response.json();
          if (!response.ok || !result.order_id) throw new Error(result.error || "Не удалось сохранить заявку. Попробуйте ещё раз.");
        }
        cart = {}; save(); render(); co.reset(); setupPickupDates(); co.querySelector(".contact-handle").hidden = true; requestKey = null; requestBody = null;
        co.style.display = "none"; drawer.classList.add("has-receipt");
        var confirmation = drawer.querySelector(".checkout-ok");
        confirmation.replaceChildren();
        drawer.querySelector("#cart-title").textContent = "Самовывоз";
        var icon = document.createElement("span"); icon.className="receipt-check"; icon.setAttribute("aria-hidden","true"); icon.textContent="✓";
        var title = document.createElement("h3"); title.textContent = "Заявка отправлена";
        var description = document.createElement("p"); description.className="receipt-message"; description.textContent = "Менеджер свяжется с вами, чтобы подтвердить заказ.";
        var note = document.createElement("p"); note.className="receipt-test";
        note.textContent = isPreview ? "Тестовое оформление. Письмо и уведомление не отправлены." : "Локальная проверка. Ресторан не получил заявку.";
        confirmation.append(icon,title,description,note);
        if (isPreview) {
          var sample = document.createElement("details"), label = document.createElement("summary");
          label.textContent = "Что получат менеджеры"; sample.append(label);
          var telegramLabel = document.createElement("h4"); telegramLabel.textContent="Уведомление в Telegram";
          var telegram = document.createElement("p"); telegram.className="receipt-telegram"; telegram.textContent = "Новая заявка на самовывоз. Полный заказ отправлен на рабочую почту.";
          var emailLabel = document.createElement("h4"); emailLabel.textContent = "Письмо на почту";
          var emailText = document.createElement("pre"); emailText.className = "pickup-email-preview"; emailText.textContent = emailPreview;
          sample.append(telegramLabel,telegram,emailLabel,emailText); confirmation.append(sample);
        }
        choices.forEach(function (choice) { choice.close(); });
        confirmation.hidden = false; drawer.querySelector(".drawer__scroll").scrollTop=0; confirmation.focus();
      } catch (failure) {
        error.textContent = failure.name === "AbortError" ? "Не получен ответ. Повторите отправку: повторная заявка не создастся." : failure.message;
        error.hidden = false;
      } finally {
        clearTimeout(timer); pendingOrder = false; submit.disabled = false; submit.textContent = "Отправить менеджеру";
      }
    });
  }

  // ---------- full menu page ----------
  var mroot = document.getElementById("menu-root");
  if (mroot) {
    var tabs = document.querySelector(".tabs__in");
    var links = tabs.querySelectorAll("a");
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("is-active", on);
          if (on) a.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
        });
      });
    }, { rootMargin: "-130px 0px -65% 0px" });
    document.querySelectorAll(".mcat").forEach(function (s) { io.observe(s); });
  }

  window.addEventListener("cart:refresh", render);
  render();
})();
