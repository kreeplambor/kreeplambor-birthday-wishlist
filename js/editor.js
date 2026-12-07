/* Редактор вишлиста: состояние, формы, предпросмотр и экспорт js/data.js. */
(function () {
  "use strict";

  var Core = window.WishlistCore;

  var refs = {
    list: document.getElementById("editor-list"),
    listEmpty: document.getElementById("editor-list-empty"),
    form: document.getElementById("item-form"),
    formEmpty: document.getElementById("editor-form-empty"),
    status: document.getElementById("editor-status"),
    count: document.getElementById("editor-count"),
    dirty: document.getElementById("editor-dirty"),
    title: document.getElementById("field-title"),
    image: document.getElementById("field-image"),
    description: document.getElementById("field-description"),
    offers: document.getElementById("offers-list"),
    offersError: document.getElementById("offers-error"),
    addItem: document.getElementById("add-item"),
    addOffer: document.getElementById("add-offer"),
    download: document.getElementById("download-data"),
    copyData: document.getElementById("copy-data"),
    toggleGit: document.getElementById("toggle-git"),
    gitHelp: document.getElementById("git-help"),
    gitCommands: document.getElementById("git-commands"),
    copyGit: document.getElementById("copy-git"),
    preview: document.getElementById("preview"),
    previewEmpty: document.getElementById("preview-empty")
  };

  var state = {
    items: [],
    selected: 0,
    dirty: false,
    results: [],
    hasErrors: true
  };

  var FIELD_MAP = {
    title: ["field-title", "field-title-error"],
    image: ["field-image", "field-image-error"],
    description: ["field-description", "field-description-error"]
  };

  init();

  function init() {
    if (!Core) {
      setStatus("Не удалось загрузить общее ядро. Проверьте подключение js/core.js.", "error");
      return;
    }
    state.items = readInitialData();
    bindEvents();
    fillForm();
    refresh();
  }

  function readInitialData() {
    var raw = window.WISHLIST_DATA;
    if (!raw || !Array.isArray(raw.items)) return [];

    return raw.items.map(function (rawItem) {
      var item = rawItem && typeof rawItem === "object" ? rawItem : {};
      var links = Array.isArray(item.links) && item.links.length
        ? item.links.map(function (rawLink) {
            var link = rawLink && typeof rawLink === "object" ? rawLink : {};
            return {
              store: text(link.store),
              url: text(link.url),
              price: priceToInput(link.price),
              currency: text(link.currency)
            };
          })
        : [emptyLink()];
      return {
        id: text(item.id) || createId(),
        title: text(item.title),
        image: text(item.image),
        description: text(item.description).replace(/\r\n?/g, "\n"),
        links: links
      };
    });
  }

  function emptyItem() {
    return {
      id: createId(),
      title: "",
      image: "",
      description: "",
      links: [emptyLink()]
    };
  }

  function emptyLink() {
    return { store: "", url: "", price: "", currency: "RUB" };
  }

  function text(value) {
    return typeof value === "string" ? value : "";
  }

  function priceToInput(value) {
    if (value === null || value === undefined || value === "") return "";
    if (typeof value === "number" && isFinite(value)) return String(value);
    return text(value).trim();
  }

  function hasLinkContent(link) {
    return Boolean(
      link.store.trim() ||
      link.url.trim() ||
      String(link.price).trim() ||
      (link.currency.trim() && link.currency.trim().toUpperCase() !== "RUB")
    );
  }

  function createId() {
    var used = Object.create(null);
    state.items.forEach(function (item) {
      if (item && item.id) used[item.id] = true;
    });
    var id;
    do {
      id = "gift-" + Math.random().toString(36).slice(2, 7);
    } while (used[id]);
    return id;
  }

  function todayIso() {
    var date = new Date();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  function currentItem() {
    return state.items[state.selected] || null;
  }

  function bindEvents() {
    refs.addItem.addEventListener("click", addItem);
    refs.addOffer.addEventListener("click", addOffer);
    refs.download.addEventListener("click", downloadData);
    refs.copyData.addEventListener("click", copyData);
    refs.copyGit.addEventListener("click", copyGitCommands);
    refs.toggleGit.addEventListener("click", toggleGit);
    refs.form.addEventListener("input", handleFormInput);
    refs.offers.addEventListener("click", handleOfferClick);
    refs.list.addEventListener("click", handleListClick);

    window.addEventListener("beforeunload", function (event) {
      if (!state.dirty) return;
      event.preventDefault();
      event.returnValue = "";
    });
  }

  function handleListClick(event) {
    var button = event.target.closest("button[data-action]");
    if (!button || !refs.list.contains(button)) return;
    var index = Number(button.dataset.index);
    var action = button.dataset.action;

    if (action === "select") {
      selectItem(index);
    } else if (action === "up") {
      moveItem(index, -1);
    } else if (action === "down") {
      moveItem(index, 1);
    } else if (action === "delete") {
      deleteItem(index);
    }
  }

  function handleOfferClick(event) {
    var button = event.target.closest("button[data-offer-remove]");
    if (!button) return;
    var index = Number(button.dataset.offerRemove);
    removeOffer(index);
  }

  function handleFormInput(event) {
    var target = event.target;
    var item = currentItem();
    if (!item) return;

    if (target.id === "field-title") item.title = target.value;
    else if (target.id === "field-image") item.image = target.value;
    else if (target.id === "field-description") item.description = target.value;
    else if (target.dataset.offerField) {
      var row = target.closest(".editor-offer");
      var index = Number(row.dataset.index);
      if (item.links[index]) item.links[index][target.dataset.offerField] = target.value;
    } else {
      return;
    }

    markDirty();
    refresh();
  }

  function selectItem(index) {
    if (!state.items[index]) return;
    state.selected = index;
    fillForm();
    refresh();
  }

  function addItem() {
    state.items.push(emptyItem());
    state.selected = state.items.length - 1;
    markDirty();
    fillForm();
    refresh();
    refs.title.focus();
  }

  function moveItem(index, direction) {
    var target = index + direction;
    if (!state.items[index] || !state.items[target]) return;
    var edited = currentItem();
    var moved = state.items.splice(index, 1)[0];
    state.items.splice(target, 0, moved);
    var editedIndex = state.items.indexOf(edited);
    state.selected = editedIndex === -1 ? 0 : editedIndex;
    markDirty();
    fillForm();
    refresh();
  }

  function deleteItem(index) {
    var item = state.items[index];
    if (!item) return;
    var name = item.title.trim() || "Без названия";
    if (!window.confirm("Удалить товар «" + name + "»? Отменить это действие не получится.")) return;
    state.items.splice(index, 1);
    if (!state.items.length) state.selected = 0;
    else if (state.selected > index) state.selected -= 1;
    else if (state.selected === index) state.selected = Math.min(index, state.items.length - 1);
    markDirty();
    fillForm();
    refresh();
  }

  function addOffer() {
    var item = currentItem();
    if (!item) return;
    item.links.push(emptyLink());
    markDirty();
    renderOffers();
    refresh();
    var inputs = refs.offers.querySelectorAll(".editor-offer");
    var last = inputs[inputs.length - 1];
    if (last) last.querySelector("input").focus();
  }

  function removeOffer(index) {
    var item = currentItem();
    if (!item || !item.links[index]) return;
    if (item.links.length === 1) item.links[0] = emptyLink();
    else item.links.splice(index, 1);
    markDirty();
    renderOffers();
    refresh();
  }

  function markDirty() {
    state.dirty = true;
  }

  function fillForm() {
    var item = currentItem();
    var hasItem = Boolean(item);
    refs.form.hidden = !hasItem;
    refs.formEmpty.hidden = hasItem;
    if (!item) {
      refs.offers.textContent = "";
      return;
    }
    refs.title.value = item.title;
    refs.image.value = item.image;
    refs.description.value = item.description;
    renderOffers();
  }

  function renderOffers() {
    var item = currentItem();
    refs.offers.textContent = "";
    if (!item) return;
    item.links.forEach(function (link, index) {
      refs.offers.appendChild(createOfferRow(link, index));
    });
  }

  function createOfferRow(link, index) {
    var row = document.createElement("div");
    row.className = "editor-offer";
    row.dataset.index = String(index);
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Магазин " + (index + 1));

    var definitions = [
      { key: "store", label: "Магазин", type: "text" },
      { key: "url", label: "URL", type: "url" },
      { key: "price", label: "Цена", type: "text" },
      { key: "currency", label: "Валюта", type: "text" }
    ];

    definitions.forEach(function (definition) {
      var id = "offer-" + index + "-" + definition.key;
      var field = document.createElement("div");
      field.className = "field";

      var label = document.createElement("label");
      label.className = "field__label field__label--small";
      label.htmlFor = id;
      label.textContent = definition.label;

      var input = document.createElement("input");
      input.className = "field__input";
      input.id = id;
      input.type = definition.type;
      input.value = link[definition.key] === undefined ? "" : link[definition.key];
      input.autocomplete = "off";
      input.dataset.offerField = definition.key;
      input.setAttribute("aria-describedby", id + "-error");
      if (definition.key === "url") input.inputMode = "url";
      if (definition.key === "price") input.inputMode = "decimal";
      if (definition.key === "currency") {
        input.maxLength = 3;
        input.placeholder = "RUB";
      }

      var error = document.createElement("p");
      error.className = "field__error";
      error.id = id + "-error";
      error.hidden = true;

      field.appendChild(label);
      field.appendChild(input);
      field.appendChild(error);
      row.appendChild(field);
    });

    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button--ghost editor-offer__remove";
    remove.dataset.offerRemove = String(index);
    remove.textContent = "Удалить магазин";
    remove.setAttribute("aria-label", "Удалить магазин " + (index + 1));
    row.appendChild(remove);
    return row;
  }

  function renderList() {
    refs.list.textContent = "";
    refs.listEmpty.hidden = state.items.length > 0;

    state.items.forEach(function (item, index) {
      var result = state.results[index];
      var invalid = result && !result.valid;
      var listItem = document.createElement("li");
      listItem.className = "editor-item";
      if (index === state.selected) listItem.classList.add("is-selected");
      if (invalid) listItem.classList.add("is-invalid");

      var name = item.title.trim() || "Без названия";

      var select = document.createElement("button");
      select.type = "button";
      select.className = "editor-item__select";
      select.dataset.action = "select";
      select.dataset.index = String(index);
      if (index === state.selected) select.setAttribute("aria-current", "true");

      var title = document.createElement("span");
      title.className = "editor-item__title";
      title.textContent = name;
      var id = document.createElement("span");
      id.className = "editor-item__id";
      id.textContent = item.id;
      select.appendChild(title);
      select.appendChild(id);

      if (invalid) {
        var badge = document.createElement("span");
        badge.className = "editor-item__badge";
        badge.textContent = "Есть ошибки";
        select.appendChild(badge);
      }

      var actions = document.createElement("div");
      actions.className = "editor-item__actions";
      actions.appendChild(createActionButton("up", index, "Выше", "Поднять «" + name + "» выше", index === 0));
      actions.appendChild(createActionButton("down", index, "Ниже", "Опустить «" + name + "» ниже", index === state.items.length - 1));
      actions.appendChild(createActionButton("delete", index, "Удалить", "Удалить «" + name + "»", false));

      listItem.appendChild(select);
      listItem.appendChild(actions);
      refs.list.appendChild(listItem);
    });
  }

  function createActionButton(action, index, label, ariaLabel, disabled) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "button button--ghost editor-item__action";
    if (action === "delete") button.classList.add("editor-item__action--danger");
    button.dataset.action = action;
    button.dataset.index = String(index);
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    button.disabled = disabled;
    return button;
  }

  function refresh() {
    state.results = validateState();
    state.hasErrors = state.results.some(function (result) {
      return !result.valid;
    });
    renderList();
    applyFieldErrors();
    renderPreview();
    updateCount();
    updateDirty();
    updateStatus();
    updateActions();
  }

  function updateCount() {
    var total = state.items.length;
    var words = total % 10 === 1 && total % 100 !== 11
      ? "товар"
      : total % 10 >= 2 && total % 10 <= 4 && (total % 100 < 10 || total % 100 >= 20)
        ? "товара"
        : "товаров";
    refs.count.textContent = total + " " + words;
  }

  function updateDirty() {
    refs.dirty.hidden = !state.dirty;
  }

  function updateActions() {
    var blocked = state.hasErrors || state.items.length === 0;
    refs.download.disabled = blocked;
    refs.copyData.disabled = blocked;
  }

  function updateStatus() {
    if (!state.items.length) {
      setStatus("Список пуст. Добавьте первый товар.", "");
      return;
    }
    if (state.hasErrors) {
      var names = state.results
        .filter(function (result) { return !result.valid; })
        .map(function (result) { return "«" + (state.items[result.index].title.trim() || "Без названия") + "»"; });
      setStatus("Экспорт заблокирован: исправьте ошибки в товарах " + names.join(", ") + ". Поля с ошибками отмечены.", "error");
      return;
    }
    setStatus("Данные в порядке. Можно скачать или скопировать data.js.", "ok");
  }

  function setStatus(message, tone) {
    if (refs.status.textContent !== message) refs.status.textContent = message;
    refs.status.classList.toggle("is-error", tone === "error");
    refs.status.classList.toggle("is-ok", tone === "ok");
  }

  function validateState() {
    var seen = Object.create(null);

    return state.items.map(function (item, index) {
      var fields = {};

      if (!Core.isValidId(item.id)) {
        fields.id = "ID должен содержать латинские буквы, цифры и дефисы.";
      } else if (seen[item.id]) {
        fields.id = "Такой ID уже есть у другого товара.";
      }
      seen[item.id] = true;

      if (!item.title.trim()) fields.title = "Укажите название.";
      if (!item.image.trim()) fields.image = "Укажите путь к изображению.";
      else if (/^[a-z][a-z0-9+.-]*:/i.test(item.image.trim()) || /^[\\/]/.test(item.image.trim())) {
        fields.image = "Нужен относительный путь, например images/photo.webp.";
      }
      if (!item.description.trim()) fields.description = "Добавьте описание.";

      var filledLinks = item.links.filter(hasLinkContent);
      if (!filledLinks.length) fields.links = "Добавьте хотя бы один магазин с названием и ссылкой.";

      item.links.forEach(function (link, linkIndex) {
        if (!hasLinkContent(link)) return;
        if (!link.store.trim()) fields["links." + linkIndex + ".store"] = "Укажите название магазина.";
        if (!link.url.trim()) {
          fields["links." + linkIndex + ".url"] = "Укажите URL.";
        } else if (!Core.isValidHttpUrl(link.url)) {
          fields["links." + linkIndex + ".url"] = "Нужен полный адрес с http:// или https://.";
        }
        if (!Core.parsePriceInput(link.price).valid) {
          fields["links." + linkIndex + ".price"] = "Цена — число 0 или больше, либо оставьте пусто.";
        }
        if (link.currency.trim() && !Core.isValidCurrency(link.currency)) {
          fields["links." + linkIndex + ".currency"] = "Код валюты — три латинские буквы.";
        }
      });

      return {
        index: index,
        fields: fields,
        valid: Object.keys(fields).length === 0
      };
    });
  }

  function clearFieldErrors() {
    var inputs = refs.form.querySelectorAll("[aria-invalid]");
    Array.prototype.forEach.call(inputs, function (input) {
      input.removeAttribute("aria-invalid");
    });
    var errors = refs.form.querySelectorAll(".field__error");
    Array.prototype.forEach.call(errors, function (error) {
      error.hidden = true;
      error.textContent = "";
    });
  }

  function applyFieldErrors() {
    clearFieldErrors();
    var result = state.results[state.selected];
    if (!result) return;

    Object.keys(result.fields).forEach(function (key) {
      var message = result.fields[key];

      if (key === "links") {
        refs.offersError.textContent = message;
        refs.offersError.hidden = false;
        return;
      }
      if (key === "id") return;

      var input = null;
      var error = null;

      if (key.indexOf("links.") === 0) {
        var parts = key.split(".");
        input = document.getElementById("offer-" + parts[1] + "-" + parts[2]);
        error = document.getElementById("offer-" + parts[1] + "-" + parts[2] + "-error");
      } else if (FIELD_MAP[key]) {
        input = document.getElementById(FIELD_MAP[key][0]);
        error = document.getElementById(FIELD_MAP[key][1]);
      }

      if (input) input.setAttribute("aria-invalid", "true");
      if (error) {
        error.textContent = message;
        error.hidden = false;
      }
    });
  }

  function renderPreview() {
    refs.preview.textContent = "";
    var item = currentItem();
    var hasItem = Boolean(item);
    refs.previewEmpty.hidden = hasItem;
    if (!item) return;

    var links = item.links
      .filter(function (link) {
        return hasLinkContent(link) && link.store.trim() && Core.isValidHttpUrl(link.url);
      })
      .map(function (link) {
        return {
          store: link.store.trim(),
          url: link.url.trim(),
          price: Core.parsePriceInput(link.price).value,
          currency: Core.normalizeCurrency(link.currency)
        };
      });

    var previewItem = {
      id: item.id,
      title: item.title.trim(),
      image: item.image.trim() || Core.PLACEHOLDER_IMAGE,
      imageAlt: item.title.trim() || "Изображение товара",
      description: item.description.trim() || "Описание появится после заполнения.",
      links: links
    };

    refs.preview.appendChild(Core.createGiftCard(previewItem));

    if (!links.length) {
      var note = document.createElement("p");
      note.className = "editor-preview__note";
      note.textContent = "Ссылки на магазины появятся после заполнения названия и URL.";
      refs.preview.appendChild(note);
    }
  }

  function cleanItem(item) {
    return {
      id: item.id,
      title: item.title.trim(),
      image: item.image.trim(),
      imageAlt: item.title.trim(),
      description: item.description.replace(/\r\n?/g, "\n").trim(),
      links: item.links.filter(hasLinkContent).map(function (link) {
        return {
          store: link.store.trim(),
          url: link.url.trim(),
          price: Core.parsePriceInput(link.price).value,
          currency: Core.normalizeCurrency(link.currency)
        };
      })
    };
  }

  function serializeData() {
    var data = {
      updatedAt: todayIso(),
      items: state.items.map(cleanItem)
    };
    return "window.WISHLIST_DATA = " + JSON.stringify(data, null, 2) + ";\n";
  }

  function downloadData() {
    refresh();
    if (state.hasErrors) return;

    try {
      var blob = new Blob([serializeData()], { type: "text/javascript;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "data.js";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      markExported("Файл data.js скачан. Замените js/data.js, добавьте изображения и выполните git push.");
    } catch (error) {
      setStatus("Браузер не дал скачать файл. Используйте «Скопировать data.js».", "error");
    }
  }

  function copyData() {
    refresh();
    if (state.hasErrors) return;

    copyText(serializeData())
      .then(function () {
        markExported("data.js скопирован в буфер обмена. Замените файл js/data.js и опубликуйте изменения.");
      })
      .catch(function () {
        setStatus("Не удалось скопировать автоматически. Скачайте data.js кнопкой выше.", "error");
      });
  }

  function copyGitCommands() {
    copyText(refs.gitCommands.textContent)
      .then(function () {
        setStatus("Команды git скопированы.", "ok");
      })
      .catch(function () {
        setStatus("Не удалось скопировать команды. Выделите их вручную.", "error");
      });
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(value).catch(function () {
        return legacyCopy(value);
      });
    }
    return legacyCopy(value);
  }

  function legacyCopy(value) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }
      document.body.removeChild(area);
      if (copied) resolve();
      else reject(new Error("copy failed"));
    });
  }

  function markExported(message) {
    state.dirty = false;
    updateDirty();
    setStatus(message, "ok");
  }

  function toggleGit() {
    var willOpen = refs.gitHelp.hidden;
    refs.gitHelp.hidden = !willOpen;
    refs.toggleGit.setAttribute("aria-expanded", String(willOpen));
    refs.toggleGit.textContent = willOpen ? "Скрыть команды git" : "Показать команды git";
    if (willOpen) refs.copyGit.focus();
  }
})();
