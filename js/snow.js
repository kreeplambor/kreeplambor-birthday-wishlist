/* Публичная страница: декоративный снег на canvas.
   Слой закреплён во вьюпорте и не зависит от прокрутки; снежинка — символ «*».
   Настройки — в CONFIG ниже: animation: "snow" | "none". */
(function () {
  "use strict";

  var canvas = document.getElementById("snow");
  if (!canvas || typeof canvas.getContext !== "function") return;
  if (typeof window.requestAnimationFrame !== "function") return;

  var context = canvas.getContext("2d");
  if (!context) return;

  var FONT_STACK = '"Segoe UI", system-ui, sans-serif';
  var SIZE_BUCKETS = 4;
  var AUTO_MIN_COUNT = 28;
  var AUTO_MAX_COUNT = 90;
  var FLAKE_AREA = 22000;
  var MAX_DEVICE_AREA = 4000000;
  var SIZE_MIN_LIMIT = 0.25;
  var SIZE_MAX_LIMIT = 3;
  var MAX_DELTA = 0.05;

  /* Основной конфиг снега.
     animation: только "snow" включает снег; "none" и любое другое значение —
     без анимации.
     count: null — автоматически по площади (28–90), число — фиксированное (1–300).
     minSize/maxSize — размер символа «*» в em. */
  var CONFIG = {
    animation: "snow",
    count: null,
    minSize: 0.625,
    maxSize: 1
  };

  var settings = readSettings(CONFIG);
  if (settings.animation !== "snow") {
    canvas.hidden = true;
    return;
  }

  var root = document.documentElement;
  var reducedMotion = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  var flakes = [];
  var width = 0;
  var height = 0;
  var emSize = 16;
  var pixelRatio = 1;
  var snowColor = "#ffffff";
  var elapsed = 0;
  var frameId = 0;
  var resizeId = 0;
  var lastTime = 0;
  var running = false;

  init();

  function init() {
    snowColor = readSnowColor();
    observeTheme();
    observeReducedMotion();
    observeVisibility();
    observeResize();
    resize();
    syncMotion();
  }

  function readSettings(raw) {
    var source = raw && typeof raw === "object" ? raw : {};
    var animation = source.animation === "snow" ? "snow" : "none";
    var count = Number(source.count);
    var minSize = Number(source.minSize);
    var maxSize = Number(source.maxSize);

    count = isFinite(count) && count >= 1 && count <= 300 ? Math.round(count) : null;
    if (!isFinite(minSize) || minSize < SIZE_MIN_LIMIT || minSize > SIZE_MAX_LIMIT) {
      minSize = 0.625;
    }
    if (!isFinite(maxSize) || maxSize < SIZE_MIN_LIMIT || maxSize > SIZE_MAX_LIMIT) {
      maxSize = 1;
    }
    if (minSize > maxSize) {
      var swap = minSize;
      minSize = maxSize;
      maxSize = swap;
    }

    return { animation: animation, count: count, minSize: minSize, maxSize: maxSize };
  }

  function readSnowColor() {
    var value = window.getComputedStyle(root).getPropertyValue("--snow-color").trim();
    return value || "#ffffff";
  }

  function readEmSize() {
    var size = parseFloat(window.getComputedStyle(canvas).fontSize);
    return isFinite(size) && size > 0 ? size : 16;
  }

  function readPixelRatio(areaWidth, areaHeight) {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var area = areaWidth * areaHeight;
    if (!area) return 1;
    if (area * ratio * ratio > MAX_DEVICE_AREA) {
      ratio = Math.sqrt(MAX_DEVICE_AREA / area);
    }
    return Math.min(2, Math.max(0.25, ratio));
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    emSize = readEmSize();
    pixelRatio = readPixelRatio(width, height);

    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));

    snowColor = readSnowColor();
    fitFlakes();
    updateFlakes(0);
    drawFrame();
  }

  function fitFlakes() {
    var desired = settings.count === null
      ? Math.min(AUTO_MAX_COUNT, Math.max(AUTO_MIN_COUNT, Math.round((width * height) / FLAKE_AREA)))
      : settings.count;

    while (flakes.length > desired) flakes.pop();
    while (flakes.length < desired) flakes.push(createFlake());

    flakes.sort(function (a, b) {
      return b.size - a.size;
    });

    for (var index = 0; index < flakes.length; index += 1) {
      var flake = flakes[index];
      if (flake.baseX > width) flake.baseX = Math.random() * width;
      if (flake.y > height) flake.y = Math.random() * height;
    }
  }

  function createFlake() {
    var span = settings.maxSize - settings.minSize;
    var step = SIZE_BUCKETS > 1 ? span / (SIZE_BUCKETS - 1) : 0;
    var bucket = Math.min(SIZE_BUCKETS - 1, Math.floor(Math.random() * SIZE_BUCKETS));
    var size = Math.round((settings.minSize + step * bucket) * 1000) / 1000;
    var fontPixels = size * emSize;

    return {
      baseX: Math.random() * width,
      x: 0,
      y: Math.random() * height,
      size: size,
      speed: fontPixels * (1.4 + Math.random() * 1.1),
      swayAmplitude: fontPixels * (0.3 + Math.random() * 0.7),
      swaySpeed: 0.4 + Math.random() * 0.9,
      swayPhase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.5,
      alpha: 0.35 + Math.random() * 0.55
    };
  }

  function updateFlakes(delta) {
    var bottom = height + emSize * 2;
    for (var index = 0; index < flakes.length; index += 1) {
      var flake = flakes[index];
      flake.x = flake.baseX +
        Math.sin(elapsed * flake.swaySpeed + flake.swayPhase) * flake.swayAmplitude;

      if (delta <= 0) continue;

      flake.y += flake.speed * delta;
      flake.angle += flake.spin * delta;

      if (flake.y > bottom) {
        flake.y = -emSize;
        flake.baseX = Math.random() * width;
        flake.alpha = 0.35 + Math.random() * 0.55;
      }
    }
  }

  function drawFrame() {
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!flakes.length) return;

    context.fillStyle = snowColor;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";

    var currentSize = -1;
    var glyphCenter = 0;

    for (var index = 0; index < flakes.length; index += 1) {
      var flake = flakes[index];

      if (flake.size !== currentSize) {
        currentSize = flake.size;
        context.font = "600 " + currentSize + "em " + FONT_STACK;
        var metrics = context.measureText("*");
        var ascent = typeof metrics.actualBoundingBoxAscent === "number"
          ? metrics.actualBoundingBoxAscent
          : currentSize * emSize * 0.5;
        var descent = typeof metrics.actualBoundingBoxDescent === "number"
          ? metrics.actualBoundingBoxDescent
          : 0;
        glyphCenter = (ascent - descent) / 2;
      }

      context.globalAlpha = flake.alpha;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, flake.x, flake.y);
      context.rotate(flake.angle);
      context.fillText("*", 0, glyphCenter);
    }

    context.globalAlpha = 1;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function isReducedMotion() {
    return !!(reducedMotion && reducedMotion.matches);
  }

  function syncMotion() {
    if (isReducedMotion()) {
      stopLoop();
      updateFlakes(0);
      drawFrame();
      return;
    }
    startLoop();
  }

  function startLoop() {
    if (running || isReducedMotion() || document.hidden) return;
    running = true;
    lastTime = 0;
    frameId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    running = false;
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
  }

  function tick(now) {
    if (!running) return;
    frameId = window.requestAnimationFrame(tick);

    var delta = lastTime ? Math.min((now - lastTime) / 1000, MAX_DELTA) : 0;
    lastTime = now;
    elapsed += delta;

    updateFlakes(delta);
    drawFrame();
  }

  function observeTheme() {
    if (typeof window.MutationObserver !== "function") return;
    var observer = new window.MutationObserver(function () {
      snowColor = readSnowColor();
      if (!running) drawFrame();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function observeReducedMotion() {
    if (!reducedMotion) return;
    var onChange = function () {
      syncMotion();
    };
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", onChange);
    } else if (typeof reducedMotion.addListener === "function") {
      reducedMotion.addListener(onChange);
    }
  }

  function observeVisibility() {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopLoop();
        return;
      }
      if (isReducedMotion()) {
        updateFlakes(0);
        drawFrame();
        return;
      }
      startLoop();
    });
  }

  function observeResize() {
    var requestResize = function () {
      if (resizeId) return;
      resizeId = window.requestAnimationFrame(function () {
        resizeId = 0;
        resize();
        if (isReducedMotion()) {
          updateFlakes(0);
          drawFrame();
        }
      });
    };

    if (typeof window.ResizeObserver === "function") {
      new window.ResizeObserver(requestResize).observe(canvas);
    }
    window.addEventListener("resize", requestResize);
  }
})();
