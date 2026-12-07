// Páginas de producto (software/): idioma, encabezado, animaciones y descarga del último instalador.
// Usa el mismo sistema de traducción y la misma preferencia guardada que la portada (main.js).
document.addEventListener("DOMContentLoaded", function () {
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

  // Traducción: español en el HTML, inglés en data-en, data-en-html y data-en-<atributo>.
  const translatable = $$("*").filter((el) => [...el.attributes].some((a) => a.name.startsWith("data-en")));
  let lang = "es";

  function swap(el, enName, esName, read, write) {
    if (!el.hasAttribute(esName)) el.setAttribute(esName, read());
    write(lang === "en" ? el.getAttribute(enName) : el.getAttribute(esName));
  }

  function applyLanguage(next, { save = true } = {}) {
    lang = next;
    translatable.forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (name === "data-en") {
          swap(el, name, "data-es", () => el.textContent, (v) => (el.textContent = v));
        } else if (name === "data-en-html") {
          swap(el, name, "data-es-html", () => el.innerHTML, (v) => (el.innerHTML = v));
        } else if (name.startsWith("data-en-")) {
          const attr = name.slice("data-en-".length);
          swap(el, name, `data-es-${attr}`, () => el.getAttribute(attr) ?? "", (v) => el.setAttribute(attr, v));
        }
      });
    });
    document.documentElement.lang = lang;
    $$(".lang-switch button").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang))
    );
    showVersion();
    if (!save) return;
    try {
      localStorage.setItem("lang", lang);
    } catch {}
    const url = new URL(window.location.href);
    if (lang === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    history.replaceState(null, "", url);
  }

  $$(".lang-switch button").forEach((button) =>
    button.addEventListener("click", () => applyLanguage(button.dataset.lang))
  );

  // Encabezado con fondo al bajar.
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 12);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Aparición al hacer scroll.
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // Descarga: el botón apunta a la página del último release; si GitHub responde, va directo
  // al instalador y se muestra la versión. Sin respuesta, el enlace de respaldo sigue sirviendo.
  let release = null;
  function showVersion() {
    const target = $("#version");
    if (!target || !release) return;
    const mb = Math.round(release.size / 1e6);
    target.textContent = ` · v${release.version} · ${mb} MB`;
  }
  const button = $("#descargar");
  if (button) {
    fetch("https://api.github.com/repos/Alexzx396/agent-hub-releases/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const asset = data && (data.assets || []).find((a) => /-setup\.exe$/i.test(a.name));
        if (!asset || !/^https:\/\/github\.com\//.test(asset.browser_download_url)) return;
        button.href = asset.browser_download_url;
        release = { version: String(data.tag_name || "").replace(/^v/, ""), size: asset.size };
        showVersion();
      })
      .catch(() => {});
  }

  // Idioma inicial: ?lang=, luego la elección guardada, luego el idioma del navegador.
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  let saved = null;
  try {
    saved = localStorage.getItem("lang");
  } catch {}
  const initial = [fromUrl, saved].find((value) => value === "es" || value === "en")
    || (navigator.language || "").toLowerCase().startsWith("en") && "en"
    || "es";
  if (initial === "en") applyLanguage("en", { save: false });
});
