import {auth} from "./firebase-config.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {getUserProfile, setUserOnline} from "./firestore.js";
import {logoutUser} from "./auth.js";

// Topo e menu lateral iguais em todas as páginas logadas.
const page = location.pathname.split("/").pop() || "index.html";
const PUBLIC = ["voice.html", "index.html", "signup.html"];
const LINKS = [
  ["home.html", "Feed"], ["profile.html", "Meu perfil"], ["friends.html", "Amigos"],
  ["squads.html", "Squads"], ["games.html", "Jogos"], ["eventos.html", "Eventos"],
  ["universo-steam.html", "Universo Steam"]
];

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function buildTopbar() {
  let bar = document.querySelector("body > .topbar");
  if (!bar) { bar = el("header", "topbar"); document.body.prepend(bar); }
  bar.replaceChildren();
  const logo = el("a", "topbar-logo");
  logo.href = "home.html";
  logo.setAttribute("aria-label", "InsertCoin — início");
  const img = el("img", "brand-logo"); img.src = "assets/brand.png"; img.alt = "";
  logo.append(img, "InsertCoin");
  const right = el("div", "topbar-right");
  const out = el("button", "btn btn-danger", "Sair");
  out.id = "nav-logout"; out.type = "button";
  out.addEventListener("click", async () => {
    out.disabled = true;
    const uid = auth.currentUser?.uid;
    if (uid) await setUserOnline(uid, false).catch(() => {});
    await logoutUser().catch(() => {});
    location.href = "index.html";
  });
  right.append(out);
  bar.append(logo, right);
}

function buildNav() {
  const nav = el("nav");
  nav.id = "site-navigation";
  nav.setAttribute("aria-label", "Navegação principal");
  const list = el("div", "nav-links");
  for (const [href, label] of LINKS) {
    const a = el("a", null, label);
    a.href = href;
    if (href === page) a.setAttribute("aria-current", "page");
    if (href === "friends.html") { const b = el("span", "nav-badge"); b.hidden = true; a.append(b); }
    list.append(a);
  }
  const card = el("a", "nav-user");
  card.href = "profile.html";
  card.hidden = true;
  nav.append(list, card);
  document.body.append(nav);
  document.body.classList.add("with-navigation");
  return {list, card, badge: list.querySelector(".nav-badge")};
}

function fillUser({list, card, badge}, user, profile) {
  if (profile?.isAdmin) {
    const a = el("a", "nav-admin", "Admin");
    a.href = "admin.html";
    if (page === "admin.html") a.setAttribute("aria-current", "page");
    list.append(a);
  }
  const reqs = profile?.friendRequests?.length || 0;
  if (reqs) { badge.textContent = reqs; badge.hidden = false; }

  const nick = profile?.nickname || user.email || "?";
  const xp = profile?.xp || 0;
  const avatar = el("span", "avatar");
  if (profile?.avatarUrl) {
    const img = el("img"); img.src = profile.avatarUrl; img.alt = ""; avatar.append(img);
  } else avatar.textContent = nick[0].toUpperCase();
  const info = el("span", "nav-user-info");
  info.append(el("strong", null, nick), el("small", null, "Nível " + (profile?.level || 1)));
  const top = el("span", "nav-user-top"); top.append(avatar, info);
  const label = el("span", "xp-label"); label.append(el("span", null, "XP"), el("span", null, xp));
  const bar = el("span", "xp-bar-wrap"); const fill = el("span", "xp-bar-fill");
  fill.style.width = (xp % 100) + "%"; bar.append(fill);
  card.replaceChildren(top, label, bar);
  card.hidden = false;
}

if (!PUBLIC.includes(page)) {
  buildTopbar();
  const nav = buildNav();
  onAuthStateChanged(auth, async user => {
    const btn = document.getElementById("nav-logout");
    if (!user) {
      const enter = el("a", "btn btn-primary", "Entrar"); enter.href = "index.html";
      btn?.replaceWith(enter);
      return;
    }
    const profile = await getUserProfile(user.uid).catch(() => null);
    fillUser(nav, user, profile);
  });
}
