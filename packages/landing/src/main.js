// Shared behaviour for every Oqadal marketing page.
// Each feature only runs when its markup is on the current page.

// ---- Contact address used by the Contact page and demo links ----
const CONTACT_EMAIL = "hello@oqadal.com";

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Pre-launch: take blurred CTAs out of the keyboard order and screen-reader actions ----
if (document.documentElement.classList.contains("prelaunch")) {
  document.querySelectorAll("[data-launch]").forEach((el) => {
    el.removeAttribute("href");
    el.setAttribute("aria-disabled", "true");
    el.setAttribute("tabindex", "-1");
    el.setAttribute("title", "Available at launch");
    el.addEventListener("click", (e) => e.preventDefault());
  });
}

// ---- Demo links ----
const demoLink = $("demoLink");
if (demoLink && !document.documentElement.classList.contains("prelaunch")) {
  demoLink.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Oqadal demo request");
}

// ---- Contact page ----
document.querySelectorAll(".contact-email-link").forEach((a) => {
  a.href = "mailto:" + CONTACT_EMAIL;
  a.textContent = CONTACT_EMAIL;
});
const contactForm = $("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(contactForm);
    const v = (k) => String(f.get(k) || "").trim();
    const ok = v("name") && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email")) && v("company") && v("message");
    $("contactError").hidden = !!ok;
    if (!ok) return;
    const body = [
      v("message"),
      "",
      "---",
      `Name: ${v("name")}`,
      `Email: ${v("email")}`,
      `Company: ${v("company")}`,
      v("role") ? `Role: ${v("role")}` : null,
      v("platform") ? `Platform: ${v("platform")}` : null,
      v("size") ? `Customers with logins: ${v("size")}` : null,
    ].filter((line) => line !== null).join("\n");
    const subject = `${v("topic")}: ${v("company")}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $("contactSent").hidden = false;
  });
}

// ---- Nav: border on scroll, mobile menu ----
const nav = $("nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });
const navToggle = $("navToggle");
const navLinks = $("navLinks");
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});

// ---- Hero chat: messages appear one after another ----
const chatBody = $("chatBody");
if (chatBody) {
  const msgs = [...chatBody.querySelectorAll(".msg")];
  const typing = $("typing");
  if (reduceMotion) {
    msgs.forEach((m) => m.classList.add("show"));
  } else {
    let t = 400;
    msgs.forEach((m) => {
      const isBot = m.classList.contains("bot");
      if (isBot) {
        setTimeout(() => { m.before(typing); typing.classList.add("show"); }, t);
        t += 1100;
      }
      setTimeout(() => { typing.classList.remove("show"); m.classList.add("show"); }, t);
      t += isBot ? 1400 : 700;
    });
  }
}

// ---- Industry tabs ----
const tabsEl = $("industryTabs");
if (tabsEl) {
  const industries = [
    { name: "E-commerce", qs: ["Where is my order?", "Has my refund been processed?", "How much have I spent with you this year?", "How many loyalty points do I have?", "Cancel my last order."], sys: [["Shopify", 1], ["Stripe", 1], ["WooCommerce", 0], ["BigCommerce", 0], ["ShipStation", 0], ["Canada Post / UPS", 0]] },
    { name: "Subscriptions & SaaS", qs: ["When does my plan renew?", "What's on my next invoice?", "How much usage have I had this month?", "How many seats are we paying for?", "Show my billing history."], sys: [["Stripe", 1], ["Postgres", 1], ["Chargebee", 0], ["Recurly", 0]] },
    { name: "Banking & fintech", qs: ["How much did I spend on food delivery in 2026?", "What's my current balance?", "Do I have pending transactions?", "When is my statement date?", "Is my card active?"], sys: [["Plaid", 0], ["Flinks", 0], ["Core banking via partners", 0]] },
    { name: "Insurance", qs: ["What is my deductible?", "Does my plan cover physiotherapy?", "What's happening with my claim?", "When is my next payment due?", "Download my policy documents."], sys: [["Guidewire", 0], ["Applied Epic", 0]] },
    { name: "Utilities & telecom", qs: ["What's my current bill?", "Compare my energy use this winter to last winter.", "Can I set up a payment arrangement?", "Is there an outage on my account?"], sys: [["Billing system via API", 1], ["Metering data via database", 1], ["CRM", 0]] },
    { name: "Fitness & clinics", qs: ["How many classes do I have left?", "When is my next appointment?", "When does my membership expire?", "Send me my receipts."], sys: [["Mindbody", 0], ["Jane App", 0], ["Calendly", 0]] },
    { name: "Property", qs: ["What's my rent balance?", "What's the status of my maintenance request?", "When does my lease end?"], sys: [["Yardi", 0], ["Buildium", 0], ["AppFolio", 0]] },
    { name: "Education", qs: ["How much do I owe in fees?", "Have my grades been posted?", "What's my enrolment status?"], sys: [["Student information systems via API", 1]] },
  ];
  const qCloud = $("qCloud");
  const sysChips = $("sysChips");
  const render = (i) => {
    [...tabsEl.children].forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
    const ind = industries[i];
    qCloud.innerHTML = ind.qs.map((q) => `<div class="q">“${q}”</div>`).join("");
    sysChips.innerHTML = ind.sys.map(([s, live]) => `<span class="chip${live ? "" : " soon"}">${s}</span>`).join("");
  };
  industries.forEach((ind, i) => {
    const b = document.createElement("button");
    b.className = "tab";
    b.setAttribute("role", "tab");
    b.textContent = ind.name;
    b.addEventListener("click", () => render(i));
    tabsEl.appendChild(b);
  });
  render(0);
}

// ---- Connector roadmap ----
const connectorsEl = $("connectors");
if (connectorsEl) {
  const connectors = [
    ["Payments & billing", ["Stripe"], ["Chargebee", "Recurly", "Moneris", "Square"]],
    ["E-commerce", ["Shopify"], ["WooCommerce", "BigCommerce", "ShipStation", "Canada Post / UPS"]],
    ["Databases", ["Postgres", "MySQL"], ["SQL Server", "Snowflake", "BigQuery"]],
    ["Generic", ["OpenAPI import", "MCP servers"], ["GraphQL"]],
    ["CRM & helpdesk", ["Zendesk handoff"], ["Salesforce", "HubSpot", "Intercom", "Freshdesk"]],
    ["Financial data", [], ["Plaid", "Flinks", "Core banking via partners"]],
    ["Insurance", [], ["Guidewire", "Applied Epic"]],
    ["Bookings & health", [], ["Mindbody", "Jane App", "Calendly"]],
    ["Property", [], ["Yardi", "Buildium", "AppFolio"]],
  ];
  connectorsEl.innerHTML = connectors
    .map(([cat, now, later]) =>
      `<div class="cat">${cat}</div><div class="chips">${now.map((c) => `<span class="chip">${c}</span>`).join("")}${later.map((c) => `<span class="chip soon">${c}</span>`).join("")}</div>`)
    .join("");
}

// ---- Code tabs ----
const codeTabs = document.querySelectorAll(".code-tab");
codeTabs.forEach((tab) => tab.addEventListener("click", () => {
  codeTabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
  $("code-embed").hidden = tab.dataset.code !== "embed";
  $("code-token").hidden = tab.dataset.code !== "token";
}));

// ---- ROI calculator ----
if ($("vol")) {
  const fmt = (n) => "$" + Math.round(n).toLocaleString("en-CA");
  const ids = ["vol", "routine", "cost", "res"];
  const el = Object.fromEntries(ids.map((id) => [id, $(id)]));
  const calc = () => {
    const vol = +el.vol.value, routine = +el.routine.value / 100, cost = +el.cost.value, res = +el.res.value / 100;
    $("volOut").textContent = vol.toLocaleString("en-CA");
    $("routineOut").textContent = Math.round(routine * 100) + "%";
    $("costOut").textContent = "$" + cost.toFixed(2);
    $("resOut").textContent = Math.round(res * 100) + "%";
    const resolved = vol * routine * res;
    const saved = resolved * cost;
    const fee = resolved * 0.5;
    const mau = vol * routine; // rough proxy: one active customer per routine contact
    const plan = mau <= 2000 ? ["Starter", 399] : mau <= 20000 ? ["Growth", 1499] : ["Enterprise", 4000];
    const net = saved - fee - plan[1];
    $("resolved").textContent = Math.round(resolved).toLocaleString("en-CA");
    $("saved").textContent = fmt(saved);
    $("fee").textContent = "−" + fmt(fee);
    $("plan").textContent = plan[0] + " (" + (plan[0] === "Enterprise" ? "from " : "") + fmt(plan[1]) + ")";
    $("net").textContent = (net < 0 ? "−" : "") + fmt(Math.abs(net));
  };
  ids.forEach((id) => el[id].addEventListener("input", calc));
  calc();
}

// ---- Reveal on scroll ----
const reveals = document.querySelectorAll(".reveal");
if (!reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  reveals.forEach((n) => io.observe(n));
} else {
  reveals.forEach((n) => n.classList.add("in"));
}
