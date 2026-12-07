/* Общее ядро вишлиста: валидация, форматирование и безопасная сборка карточки. */
(function (window, document) {
  "use strict";

  var ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
  var CURRENCY_PATTERN = /^[A-Za-z]{3}$/;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var PLACEHOLDER_IMAGE = "images/placeholder.svg";

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function isNonEmptyString(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  function trimString(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function warn(message, detail) {
    if (typeof console === "undefined" || !console.warn) return;
    if (detail === undefined) console.warn("[Wishlist] " + message);
    else console.warn("[Wishlist] " + message, detail);
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function isValidId(value) {
    return typeof value === "string" && ID_PATTERN.test(value);
  }

  function isValidCurrency(value) {
    return typeof value === "string" && CURRENCY_PATTERN.test(value.trim());
  }

  function isValidHttpUrl(value) {
    if (!isNonEmptyString(value)) return false;
    var url;
    try {
      url = new URL(value.trim());
    } catch (error) {
      return false;
    }
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  }

  function normalizeCurrency(value) {
    return isValidCurrency(value) ? value.trim().toUpperCase() : "RUB";
  }

  function parsePriceInput(value) {
    if (value === null || value === undefined) return { value: null, valid: true };
    if (typeof value === "number") {
      return isFinite(value) && value >= 0
        ? { value: value, valid: true }
        : { value: null, valid: false };
    }
    var text = String(value).trim().replace(",", ".");
    if (text === "") return { value: null, valid: true };
    var parsed = Number(text);
    return isFinite(parsed) && parsed >= 0
      ? { value: parsed, valid: true }
      : { value: null, valid: false };
  }

  function parseDate(value) {
    if (typeof value !== "string") return null;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return null;
    }
    return { iso: value.trim(), date: date };
  }

  function formatDate(value) {
    var parsed = parseDate(value);
    if (!parsed) return null;
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
      }).format(parsed.date);
    } catch (error) {
      return null;
    }
  }

  function formatPrice(price, currency) {
    var parsed = parsePriceInput(price);
    if (!parsed.valid || parsed.value === null) return null;
    var code = normalizeCurrency(currency);
    try {
      return new Intl.NumberFormat("ru-RU", {
        style: "currency",
        currency: code,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }).format(parsed.value);
    } catch (error) {
      return new Intl.NumberFormat("ru-RU", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }).format(parsed.value) + " " + code;
    }
  }

  function parseParagraphs(text) {
    if (typeof text !== "string") return [];
    return text
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map(function (paragraph) {
        return paragraph.trim();
      })
      .filter(Boolean);
  }

  function validateLink(link, index) {
    var errors = [];
    var label = "ссылка" + (typeof index === "number" ? " №" + (index + 1) : "");
    if (!isObject(link)) {
      return { link: null, errors: [label + ": ожидался объект"] };
    }
    var store = trimString(link.store);
    if (!store) errors.push(label + ": не указан магазин");
    if (!isValidHttpUrl(link.url)) errors.push(label + ": нужен полный URL с http:// или https://");
    if (errors.length) return { link: null, errors: errors };

    var price = parsePriceInput(link.price);
    if (!price.valid) warn(label + ": некорректная цена, будет показано «Уточнить на сайте»");

    return {
      link: {
        store: store,
        url: trimString(link.url),
        price: price.value,
        currency: normalizeCurrency(link.currency)
      },
      errors: []
    };
  }

  function validateItem(item, index, seenIds) {
    var label = "товар" + (typeof index === "number" ? " №" + (index + 1) : "");
    if (!isObject(item)) {
      return { item: null, errors: [label + ": ожидался объект"] };
    }

    var errors = [];
    var id = trimString(item.id);

    if (!isValidId(id)) {
      errors.push(label + ": некорректный id, нужны латинские буквы, цифры и дефисы");
    } else if (seenIds && seenIds[id]) {
      errors.push(label + ": id «" + id + "» повторяется");
    } else if (seenIds) {
      seenIds[id] = true;
    }

    if (!isNonEmptyString(item.title)) errors.push(label + ": пустое название");
    if (!isNonEmptyString(item.description)) errors.push(label + ": пустое описание");
    if (!isNonEmptyString(item.image)) errors.push(label + ": не указан путь к изображению");
    if (!isNonEmptyString(item.imageAlt)) errors.push(label + ": не указан alt изображения");

    var links = [];
    if (!Array.isArray(item.links)) {
      errors.push(label + ": links должен быть массивом");
    } else {
      item.links.forEach(function (rawLink, linkIndex) {
        var result = validateLink(rawLink, linkIndex);
        result.errors.forEach(function (message) {
          warn(message);
        });
        if (result.link) links.push(result.link);
      });
      if (!links.length) errors.push(label + ": нет ни одной корректной ссылки");
    }

    if (errors.length) return { item: null, errors: errors };

    return {
      item: {
        id: id,
        title: item.title.trim(),
        image: item.image.trim(),
        imageAlt: item.imageAlt.trim(),
        description: item.description.trim(),
        links: links
      },
      errors: []
    };
  }

  function validateData(data) {
    var result = { items: [], updatedAt: null, errors: [] };

    if (!isObject(data)) {
      result.errors.push("window.WISHLIST_DATA не найден или имеет неверный формат");
      warn(result.errors[0]);
      return result;
    }

    if (!Array.isArray(data.items)) {
      result.errors.push("WISHLIST_DATA.items должен быть массивом");
      warn(result.errors[0]);
      return result;
    }

    var seenIds = Object.create(null);
    data.items.forEach(function (rawItem, index) {
      var validated = validateItem(rawItem, index, seenIds);
      if (validated.item) {
        result.items.push(validated.item);
        return;
      }
      validated.errors.forEach(function (message) {
        warn(message);
      });
    });

    var updatedAt = parseDate(data.updatedAt);
    if (updatedAt) {
      result.updatedAt = updatedAt.iso;
    } else if (data.updatedAt !== undefined) {
      warn("updatedAt: ожидалась дата в формате YYYY-MM-DD");
    }

    return result;
  }

  function createIcon(name, className) {
    var icon = document.createElementNS(SVG_NS, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "2");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    if (className) icon.setAttribute("class", className);

    var path = document.createElementNS(SVG_NS, "path");
    if (name === "external") {
      path.setAttribute("d", "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5");
    } else {
      path.setAttribute("d", "m6 9 6 6 6-6");
    }
    icon.appendChild(path);
    return icon;
  }

  function createOffer(link) {
    var item = element("li", "offers__item");
    var anchor = element("a", "offer");
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";

    anchor.appendChild(element("span", "offer__store", link.store));

    var priceText = formatPrice(link.price, link.currency);
    var price = element("span", "offer__price", priceText || "Уточнить на сайте");
    if (!priceText) price.classList.add("offer__price--unknown");
    anchor.appendChild(price);
    anchor.appendChild(createIcon("external", "offer__icon"));

    item.appendChild(anchor);
    return item;
  }

  function createGiftCard(item) {
    var card = element("article", "gift-card");
    var media = element("div", "gift-card__media");
    var image = document.createElement("img");
    image.className = "gift-card__image";
    image.src = item.image;
    image.alt = item.imageAlt;
    image.width = 800;
    image.height = 600;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("load", function onImageLoad() {
      if (!image.naturalWidth || !image.naturalHeight) return;
      image.width = image.naturalWidth;
      image.height = image.naturalHeight;
    });
    image.addEventListener("error", function onImageError() {
      if (image.getAttribute("src") === PLACEHOLDER_IMAGE) return;
      image.classList.add("gift-card__image--placeholder");
      image.setAttribute("src", PLACEHOLDER_IMAGE);
    });
    media.appendChild(image);

    var content = element("div", "gift-card__content");
    var description = element("div", "gift-card__description");
    parseParagraphs(item.description).forEach(function (paragraph) {
      description.appendChild(element("p", null, paragraph));
    });
    content.appendChild(description);

    var offers = element("ul", "offers");
    offers.setAttribute("aria-label", "Магазины и цены");
    (item.links || []).forEach(function (link) {
      offers.appendChild(createOffer(link));
    });
    content.appendChild(offers);

    card.appendChild(media);
    card.appendChild(content);
    return card;
  }

  window.WishlistCore = {
    PLACEHOLDER_IMAGE: PLACEHOLDER_IMAGE,
    isValidId: isValidId,
    isValidCurrency: isValidCurrency,
    isValidHttpUrl: isValidHttpUrl,
    normalizeCurrency: normalizeCurrency,
    parsePriceInput: parsePriceInput,
    parseDate: parseDate,
    formatPrice: formatPrice,
    formatDate: formatDate,
    parseParagraphs: parseParagraphs,
    validateLink: validateLink,
    validateItem: validateItem,
    validateData: validateData,
    createIcon: createIcon,
    createOffer: createOffer,
    createGiftCard: createGiftCard
  };
})(window, document);
