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

const main = document.querySelector("main");
const views = new Map();
const originalTitle = document.title;
const original = document.createElement("div");
original.append(...main.childNodes);
main.append(original);
const reader = document.createElement("article");
reader.className = "reader";
reader.tabIndex = -1;
reader.hidden = true;
main.append(reader);

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function link(title, href) {
  const anchor = element("a", title);
  anchor.href = href;
  return anchor;
}

function group(title) {
  const details = document.createElement("details");
  details.append(element("summary", title));
  return details;
}

async function page(path) {
  if (location.pathname.endsWith("/" + path)) return original;
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  const doc = new DOMParser().parseFromString(await response.text(), "text/html");
  return doc.querySelector("main");
}

function entry(parent, source, title, key, path, description, date) {
  const url = path + "#" + key;
  views.set(key, { title, source: source.href, description, date });
  parent.append(link(title, url));
  if (original.contains(source)) source.href = url;
}

function publications(content) {
  const section = group("Publications");
  section.append(link("All publications", "publications.html"));
  for (const year of content.querySelectorAll(".year")) {
    const folder = group(year.querySelector("h2").textContent);
    for (const post of year.querySelectorAll("li")) {
      const source = post.querySelector("a");
      const slug = new URL(source.href).pathname.split("/").filter(Boolean).pop();
      entry(folder, source, source.textContent, slug, "publications.html",
        source.dataset.overview, post.querySelector("time").textContent);
    }
    section.append(folder);
  }
  return section;
}

function projects(content) {
  const section = group("Code & Projects");
  section.append(link("All projects", "projects.html"));
  section.append(link("Identity federation automation", "projects.html#federation"));
  for (const project of content.querySelectorAll(".project")) {
    const scripts = project.querySelectorAll('a[href^="https://gist.githubusercontent.com/"]');
    for (const source of scripts) {
      const key = new URL(source.href).pathname.split("/").pop();
      const title = scripts.length > 1 ? source.textContent.replace("Read the ", "") : project.querySelector("h2").textContent;
      entry(section, source, title.charAt(0).toUpperCase() + title.slice(1),
        key, "projects.html", project.querySelector("p").textContent);
    }
  }
  return section;
}

async function showSource(url) {
  const code = element("pre", "Loading source…");
  code.tabIndex = 0;
  reader.append(code);
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Source unavailable");
    code.textContent = await response.text();
  } catch {
    code.textContent = "The preview is unavailable. Use the source link above.";
  }
}

function display() {
  const key = location.hash.slice(1);
  const view = views.get(key);
  const selectedProject = ["botcommand", "federation"].includes(key);
  for (const project of original.querySelectorAll(".project")) {
    project.hidden = selectedProject && project.id !== key;
  }
  const intro = original.querySelector(".lead");
  if (intro && original.querySelector(".project")) intro.hidden = selectedProject;
  if (selectedProject) original.querySelector("h1").textContent = key === "botcommand" ? "Research & Development" : "Code & Projects";
  else if (original.querySelector(".project")) original.querySelector("h1").textContent = "Code & Projects";
  original.hidden = Boolean(view);
  reader.hidden = !view;
  reader.replaceChildren();
  document.title = originalTitle;
  for (const item of menu.querySelectorAll("a")) {
    const here = location.pathname.replace(/index\.html$/, "");
    const current = item.pathname === here && item.hash === (view || ["botcommand", "federation"].includes(key) ? location.hash : "");
    if (!current) {
      item.removeAttribute("aria-current");
      continue;
    }
    item.setAttribute("aria-current", "page");
    for (let parent = item.parentElement; parent !== menu; parent = parent.parentElement) {
      if (parent.tagName === "DETAILS") parent.open = true;
    }
    if (!narrow.matches) {
      const side = menu.parentElement;
      const bounds = item.getBoundingClientRect();
      if (bounds.bottom > innerHeight || bounds.top < 0) side.scrollTop += bounds.top - innerHeight / 2;
    }
  }
  if (!view) {
    const target = document.getElementById(key);
    if (selectedProject) window.scrollTo(0, 0);
    else if (target && original.contains(target)) target.scrollIntoView();
    return;
  }
  document.title = view.title + " | Vinay Kalra";
  reader.append(element("h1", view.title));
  if (view.date) reader.append(element("p", "Oracle A-Team Chronicles · " + view.date));
  reader.append(element("p", view.description));
  if (view.source) {
    const external = link(view.date ? "Open original article ↗" : "Open source file ↗", view.source);
    external.target = "_blank";
    external.rel = "noopener noreferrer";
    reader.append(external);
    if (view.date) {
      const frame = document.createElement("iframe");
      frame.title = view.title;
      frame.src = view.source;
      reader.append(frame);
    } else {
      showSource(view.source);
    }
  }
  window.scrollTo(0, 0);
  reader.focus({ preventScroll: true });
}

toggle.addEventListener("click", () => setExpanded(menu.hidden));
menu.addEventListener("click", event => {
  if (narrow.matches && event.target.closest("a")) setExpanded(false);
});
narrow.addEventListener("change", updateLayout);
updateLayout();

async function buildMenu() {
  const posts = group("My Post");
  for (const number of [1, 2]) {
    const key = "post-" + number;
    const title = "Post " + number;
    views.set(key, { title, description: "Coming soon." });
    posts.append(link(title, "./#" + key));
  }

  const research = group("Research & Development");
  research.append(link("BotCommand", "projects.html#botcommand"));
  const about = menu.querySelector('a[href="./"]');
  const codeLink = menu.querySelector('a[href="projects.html"]');
  const archiveLink = menu.querySelector('a[href="publications.html"]');
  const [code, archive] = await Promise.allSettled([page("projects.html"), page("publications.html")]);
  menu.replaceChildren(about, posts, research,
    code.status === "fulfilled" ? projects(code.value) : codeLink,
    archive.status === "fulfilled" ? publications(archive.value) : archiveLink);
  window.addEventListener("hashchange", display);
  display();
}
buildMenu();
