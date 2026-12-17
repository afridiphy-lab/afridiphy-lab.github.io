/* Menu, light/dark switch and BibTeX copy buttons. */
(function () {
  "use strict";

  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  /* ---- light / dark theme ------------------------------------------ */
  function currentTheme() {
    var chosen = root.getAttribute("data-theme");
    if (chosen === "dark" || chosen === "light") return chosen;
    return media && media.matches ? "dark" : "light";
  }

  function labelToggles() {
    var dark = currentTheme() === "dark";
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-label", dark ? "Use light theme" : "Use dark theme");
    }
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-theme-toggle]") : null;
    if (!button) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
    labelToggles();
  });

  if (media && media.addEventListener) media.addEventListener("change", labelToggles);
  labelToggles();

  /* ---- mobile menu ----------------------------------------------- */
  var header = document.querySelector(".site-header");
  var menuButton = document.querySelector("[data-menu-toggle]");

  function setMenu(open) {
    header.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (header && menuButton) {
    menuButton.addEventListener("click", function () {
      setMenu(!header.classList.contains("menu-open"));
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("menu-open")) {
        setMenu(false);
        menuButton.focus();
      }
    });
  }

  /* ---- copy BibTeX ----------------------------------------------- */
  function selectText(element) {
    var range = document.createRange();
    range.selectNodeContents(element);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-copy]") : null;
    if (!button) return;
    var pre = button.parentNode.querySelector("pre");
    if (!pre) return;

    function show(message) {
      button.textContent = message;
      window.setTimeout(function () { button.textContent = "Copy"; }, 1800);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pre.textContent).then(
        function () { show("Copied"); },
        function () { selectText(pre); show("Selected"); }
      );
    } else {
      selectText(pre);
      show("Selected");
    }
  });
})();
