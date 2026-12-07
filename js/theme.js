/* Ранняя инициализация темы: выполняется в <head> до первой отрисовки. */
(function () {
  "use strict";

  var STORAGE_KEY = "wishlist-theme";
  var COLORS = { light: "#f7f5f1", dark: "#141310" };
  var root = document.documentElement;
  var media = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  var current = readPreference() || systemTheme();

  applyTheme(current);

  if (media) {
    var onSystemChange = function (event) {
      if (readPreference()) return;
      applyTheme(event.matches ? "dark" : "light");
    };
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", onSystemChange);
    } else if (typeof media.addListener === "function") {
      media.addListener(onSystemChange);
    }
  }

  document.addEventListener("DOMContentLoaded", initToggles);

  function systemTheme() {
    return media && media.matches ? "dark" : "light";
  }

  function readPreference() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function writePreference(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      /* Хранилище недоступно: тема работает в пределах текущей сессии. */
    }
  }

  function applyTheme(value) {
    current = value === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", current);
    root.style.colorScheme = current;
    applyMetaThemeColor();
    syncToggles();
  }

  function applyMetaThemeColor() {
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) return;
    var meta = metas[0];
    for (var index = 1; index < metas.length; index += 1) {
      if (metas[index].parentNode) metas[index].parentNode.removeChild(metas[index]);
    }
    meta.removeAttribute("media");
    meta.setAttribute("content", COLORS[current]);
  }

  function syncToggles() {
    var isDark = current === "dark";
    var label = isDark ? "Включить светлую тему" : "Включить тёмную тему";
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("title", label);
      var labelElement = button.querySelector("[data-theme-toggle-label]");
      if (labelElement) labelElement.textContent = label;
    });
  }

  function initToggles() {
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.addEventListener("click", function () {
        var next = current === "dark" ? "light" : "dark";
        writePreference(next);
        applyTheme(next);
      });
    });
    syncToggles();
  }

  window.WishlistTheme = {
    get: function () {
      return current;
    }
  };
})();
