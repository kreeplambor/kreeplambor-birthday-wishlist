/* Публичная страница: рендеринг списка и аккордеон с одной открытой карточкой. */
(function () {
  "use strict";

  var Core = window.WishlistCore;
  var list = document.getElementById("wishlist");
  if (!list) return;

  var emptyState = document.getElementById("wishlist-empty");
  var updatedElement = document.getElementById("wishlist-updated");
  var openId = null;

  if (!Core) {
    if (emptyState) {
      emptyState.hidden = false;
      emptyState.textContent = "Не удалось загрузить список: не найден общий модуль.";
    }
    return;
  }

  var validated = Core.validateData(window.WISHLIST_DATA);
  updateFooter(validated.updatedAt);

  if (!validated.items.length) {
    if (emptyState) emptyState.hidden = false;
    return;
  }

  var fragment = document.createDocumentFragment();
  validated.items.forEach(function (item) {
    fragment.appendChild(createListItem(item));
  });
  list.appendChild(fragment);
  list.addEventListener("click", handleListClick);

  function createListItem(item) {
    var listItem = document.createElement("li");
    listItem.className = "wish-item";
    listItem.dataset.id = item.id;

    var heading = document.createElement("h2");
    heading.className = "wish-item__heading";

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "wish-item__trigger";
    trigger.id = "trigger-" + item.id;
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", "panel-" + item.id);

    trigger.appendChild(Object.assign(document.createElement("span"), {
      className: "wish-item__title",
      textContent: item.title
    }));
    trigger.appendChild(Core.createIcon("chevron", "wish-item__chevron"));
    heading.appendChild(trigger);

    var panel = document.createElement("div");
    panel.className = "wish-item__panel";
    panel.id = "panel-" + item.id;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", trigger.id);
    panel.setAttribute("inert", "");

    var inner = document.createElement("div");
    inner.className = "wish-item__panel-inner";
    inner.appendChild(Core.createGiftCard(item));
    panel.appendChild(inner);

    listItem.appendChild(heading);
    listItem.appendChild(panel);
    return listItem;
  }

  function setExpanded(itemElement, expanded) {
    var trigger = itemElement.querySelector(".wish-item__trigger");
    var panel = itemElement.querySelector(".wish-item__panel");
    itemElement.classList.toggle("is-open", expanded);
    if (trigger) trigger.setAttribute("aria-expanded", String(expanded));
    if (panel) {
      if (expanded) panel.removeAttribute("inert");
      else panel.setAttribute("inert", "");
    }
  }

  function closeCurrent() {
    if (openId === null) return;
    var current = list.querySelector('[data-id="' + openId + '"]');
    if (current) setExpanded(current, false);
    openId = null;
  }

  function openItem(id) {
    var itemElement = list.querySelector('[data-id="' + id + '"]');
    if (!itemElement) {
      openId = null;
      return;
    }
    closeCurrent();
    setExpanded(itemElement, true);
    openId = id;
  }

  function handleListClick(event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;
    var trigger = target.closest(".wish-item__trigger");
    if (!trigger || !list.contains(trigger)) return;
    var itemElement = trigger.closest(".wish-item");
    if (!itemElement) return;
    var id = itemElement.dataset.id;
    if (openId === id) closeCurrent();
    else openItem(id);
  }

  function updateFooter(isoDate) {
    if (!updatedElement) return;
    var formatted = Core.formatDate(isoDate);
    updatedElement.textContent = formatted
      ? "Цены указаны на " + formatted + " и могут измениться на сайте магазина."
      : "Цены указаны на дату обновления и могут измениться на сайте магазина.";
  }
})();
