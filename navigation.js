const toggle = document.getElementById("toggle");
const menu = document.getElementById("menu");
const narrow = window.matchMedia("(max-width: 48rem)");

function setExpanded(open) {
  toggle.setAttribute("aria-expanded", String(open));
  menu.hidden = !open;
}

function updateLayout() {
  toggle.hidden = !narrow.matches;
  setExpanded(!narrow.matches);
}

function updateCurrentLink() {
  const current = location.pathname.replace(/index\.html$/, "") +
    (location.hash === "#botcommand" ? location.hash : "");
  for (const link of menu.querySelectorAll("a")) {
    if (link.origin === location.origin && link.pathname + link.hash === current) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

toggle.addEventListener("click", () => setExpanded(menu.hidden));
menu.addEventListener("click", () => {
  if (narrow.matches) setExpanded(false);
});
narrow.addEventListener("change", updateLayout);
window.addEventListener("hashchange", updateCurrentLink);
updateLayout();
updateCurrentLink();
