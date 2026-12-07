// Карточка блюда: на компьютере окно по центру, на телефоне шторка снизу.
(function () {
  "use strict";
  if (!window.LCart) return;
  var demoOrders = document.body.hasAttribute("data-demo-orders");
  var box = document.createElement("div");
  box.className = "dsh";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-labelledby", "dsh-t");
  box.innerHTML = '<div class="dsh__card" data-ui><span class="dsh__grip" aria-hidden="true"></span>' +
    '<button class="dsh__x" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>' +
    '<div class="dsh__scroll" tabindex="0"><div class="dsh__pic" hidden><img alt=""></div><div class="dsh__body">' +
    '<p class="dsh__cat"></p><h2 class="dsh__t" id="dsh-t"></h2>' +
    '<div class="dsh__meta"><span class="price"></span><span class="dsh__weight"></span></div>' +
    '<p class="dsh__description" hidden></p>' +
    '<div class="dsh__composition" hidden><h3>Состав</h3><p></p></div>' +
    '<div class="dsh__nutrition" hidden><h3>Пищевая ценность</h3><p></p><dl></dl></div>' +
    '<p class="dsh__note dsh__steak" hidden>Выберите прожарку стейка: от rare (51–55 °C) до well done (71–80 °C).</p>' +
    '<p class="dsh__note dsh__allergens"></p>' +
    '<button class="btn btn--red add-wide" type="button" hidden>В заказ</button>' +
    '</div></div></div>';
  document.body.appendChild(box);

  var card = box.querySelector(".dsh__card");
  var scroll = box.querySelector(".dsh__scroll");
  var photo = box.querySelector(".dsh__pic");
  var image = photo.querySelector("img");
  var closeButton = box.querySelector(".dsh__x");
  var orderButton = box.querySelector(".add-wide");
  var description = box.querySelector(".dsh__description");
  var composition = box.querySelector(".dsh__composition");
  var nutrition = box.querySelector(".dsh__nutrition");
  var metrics = [["energy", "ккал", "Калории"], ["protein", "г", "Белки"],
    ["fat", "г", "Жиры"], ["carbs", "г", "Углеводы"]];
  var formatter = new Intl.NumberFormat("ru-RU");
  var opener = null;
  var hideTimer;

  function renderNutrition(values, basis) {
    nutrition.hidden = !values || !metrics.every(function (metric) {
      return Number.isFinite(values[metric[0]]) && values[metric[0]] >= 0;
    });
    if (nutrition.hidden) return;
    nutrition.querySelector("p").textContent = basis || "На 100 г готового блюда";
    var list = nutrition.querySelector("dl");
    list.replaceChildren();
    metrics.forEach(function (metric) {
      var column = document.createElement("div");
      var term = document.createElement("dt");
      var value = document.createElement("dd");
      term.textContent = metric[2];
      value.textContent = formatter.format(values[metric[0]]) + " " + metric[1];
      column.append(term, value);
      list.appendChild(column);
    });
  }

  function open(id, from) {
    var dish = window.LCart.get(id);
    if (!dish) return;
    clearTimeout(hideTimer);
    opener = from;
    var details = dish.details || {};
    photo.hidden = !dish.pic;
    box.classList.toggle("dsh--noimg", !dish.pic);
    if (dish.pic) image.src = "img/dish-" + dish.pic + ".webp";
    else image.removeAttribute("src");
    box.querySelector(".dsh__cat").textContent = dish.cat || "";
    box.querySelector(".dsh__t").textContent = dish.name;
    box.querySelector(".price").textContent = window.LCart.rub(dish.price);
    box.querySelector(".dsh__weight").textContent = dish.w || "";
    description.textContent = details.description || "";
    description.hidden = !details.description;
    composition.querySelector("p").textContent = details.ingredients || "";
    composition.hidden = !details.ingredients;
    renderNutrition(details.nutrition, details.nutritionBasis);
    box.querySelector(".dsh__steak").hidden = id !== "goryachee-3";
    box.querySelector(".dsh__allergens").textContent = details.ingredients
      ? "Информацию об аллергенах уточните у официанта."
      : "Состав и аллергены уточните у официанта.";
    orderButton.hidden = !demoOrders;
    if (demoOrders) orderButton.dataset.add = id;
    box.hidden = false;
    scroll.scrollTop = 0;
    document.body.classList.add("dsh-open");
    box.classList.add("is-in");
    closeButton.focus({ preventScroll: true });
  }

  function close() {
    if (!box.classList.contains("is-in")) return;
    box.classList.remove("is-in");
    document.body.classList.remove("dsh-open");
    hideTimer = setTimeout(function () { box.hidden = true; }, 300);
    if (box.contains(document.activeElement) || document.activeElement === document.body) {
      opener.focus({ preventScroll: true });
    }
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest("[data-dish]");
    if (trigger) {
      event.preventDefault();
      open(trigger.dataset.dish, trigger);
    } else if (event.target === box || closeButton.contains(event.target)) {
      close();
    } else if (event.target === orderButton) {
      close();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (box.classList.contains("is-in") && box.contains(document.activeElement)) {
      if (event.key === "Escape") close();
      if (event.key === "Tab") {
        var last = orderButton.hidden ? scroll : orderButton;
        if ((event.shiftKey && document.activeElement === closeButton) ||
            (!event.shiftKey && document.activeElement === last)) {
          event.preventDefault();
          (event.shiftKey ? last : closeButton).focus({ preventScroll: true });
        }
      }
      return;
    }
    var trigger = event.target.closest('[data-dish][role="button"]');
    if (trigger && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      open(trigger.dataset.dish, trigger);
    }
  });

  var startY = null;
  var grip = box.querySelector(".dsh__grip");
  grip.addEventListener("touchstart", function (event) {
    startY = event.touches[0].clientY;
  }, { passive: true });
  grip.addEventListener("touchmove", function (event) {
    if (startY !== null) card.style.transform = "translateY(" + Math.max(0, event.touches[0].clientY - startY) + "px)";
  }, { passive: true });
  grip.addEventListener("touchend", function (event) {
    if (startY !== null && event.changedTouches[0].clientY - startY > 90) close();
    startY = null;
    card.style.transform = "";
  });
  grip.addEventListener("touchcancel", function () {
    startY = null;
    card.style.transform = "";
  });
})();
