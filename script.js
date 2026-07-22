/* ===================================================================
   Be A Buddy — Pleasantville
   Site interactions + sign-up handling
   =================================================================== */

/* -------------------------------------------------------------------
   EMAIL SETUP  (this is the "send sign-ups to my email" part)
   -------------------------------------------------------------------
   Sign-ups are sent to your inbox via Formspree. The endpoint below is
   linked to nehlasauthoff@gmail.com. Every time someone signs up as a
   buddy or a senior, you'll get an email with their name, phone, email,
   and which role they chose.

   Note: the very first time a form is submitted, Formspree sends YOU a
   one-time confirmation email to activate the form — click the link in
   it once, and all sign-ups after that arrive automatically.

   To point sign-ups at a different address, just swap this URL for a
   new Formspree endpoint.
   ------------------------------------------------------------------- */
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xpqgkpkk";

/* -------------------------------------------------------------------
   SPREADSHEET SETUP  (this is the "also put sign-ups in a spreadsheet" part)
   -------------------------------------------------------------------
   Sign-ups are ALSO added as a row in a Google Sheet, so you have an
   organized list of every name, phone, email, and emergency contact.

   To turn this on, follow the steps in google-sheet-setup.md, then paste
   the Web App URL it gives you between the quotes below. Leave it as the
   empty string "" to skip the spreadsheet (email still works either way).
   ------------------------------------------------------------------- */
const SHEETS_ENDPOINT = ""; // e.g. "https://script.google.com/macros/s/AKfy.../exec"

/* ===================================================================
   NAV — scroll shadow + mobile menu
   =================================================================== */
const nav = document.getElementById("nav");
const onScroll = () => {
  if (!nav) return;
  nav.classList.toggle("scrolled", window.scrollY > 8);
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const hamburger = document.getElementById("hamburger");
const mobileMenu = document.getElementById("mobileMenu");
if (hamburger && mobileMenu) {
  hamburger.addEventListener("click", () => {
    const open = hamburger.classList.toggle("open");
    mobileMenu.classList.toggle("open", open);
    hamburger.setAttribute("aria-expanded", String(open));
  });
  mobileMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      hamburger.classList.remove("open");
      mobileMenu.classList.remove("open");
      hamburger.setAttribute("aria-expanded", "false");
    })
  );
}

/* ===================================================================
   SCROLL REVEAL
   =================================================================== */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && revealEls.length) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in"));
}

/* ===================================================================
   SIGN-UP TABS
   =================================================================== */
const tabBuddy = document.getElementById("tab-buddy");
const tabSenior = document.getElementById("tab-senior");
const panelBuddy = document.getElementById("panel-buddy");
const panelSenior = document.getElementById("panel-senior");

function activateTab(which) {
  const buddy = which === "buddy";
  if (!tabBuddy || !tabSenior) return;
  tabBuddy.classList.toggle("active", buddy);
  tabSenior.classList.toggle("active", !buddy);
  tabBuddy.setAttribute("aria-selected", String(buddy));
  tabSenior.setAttribute("aria-selected", String(!buddy));
  panelBuddy.classList.toggle("active", buddy);
  panelSenior.classList.toggle("active", !buddy);
}

if (tabBuddy && tabSenior) {
  tabBuddy.addEventListener("click", () => activateTab("buddy"));
  tabSenior.addEventListener("click", () => activateTab("senior"));

  // Honor #buddy / #senior in the URL (links from other pages)
  const hash = window.location.hash.replace("#", "");
  if (hash === "senior") activateTab("senior");
  else if (hash === "buddy") activateTab("buddy");
}

/* ===================================================================
   SIGN-UP SUBMISSION  →  Formspree  →  your inbox
   =================================================================== */
function saveLocally(entry) {
  try {
    const key = "beabuddy_signups";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    list.push(entry);
    localStorage.setItem(key, JSON.stringify(list));
  } catch (_) { /* storage unavailable — ignore */ }
}

document.querySelectorAll(".signup-form").forEach((form) => {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Native validation first
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const role = form.dataset.role; // "Buddy" or "Senior"
    const email = form.querySelector('[name="email"]').value.trim();
    const data = {
      role,
      name: form.querySelector('[name="name"]').value.trim(),
      phone: form.querySelector('[name="phone"]').value.trim(),
      email,
      time: new Date().toLocaleString(),
      _subject: `New Be A Buddy sign-up: ${role}`,
      _replyto: email,
    };

    // Include emergency contacts if this form has them (Senior form)
    const emergencyFields = {
      "Emergency contact 1 name": "emergency1_name",
      "Emergency contact 1 phone": "emergency1_phone",
      "Emergency contact 2 name": "emergency2_name",
      "Emergency contact 2 phone": "emergency2_phone",
    };
    for (const [label, fieldName] of Object.entries(emergencyFields)) {
      const input = form.querySelector(`[name="${fieldName}"]`);
      if (input && input.value.trim()) {
        data[label] = input.value.trim();
      }
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalLabel = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending…';

    // Keep a local backup so no sign-up is ever lost
    saveLocally(data);

    // Also add a row to the Google Sheet (best-effort; never blocks email).
    // Uses text/plain so the browser doesn't send a CORS preflight request.
    if (SHEETS_ENDPOINT) {
      fetch(SHEETS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data),
      }).catch((err) => console.error("Sheet append error:", err));
    }

    const showSuccess = () => {
      const successId = role === "Buddy" ? "success-buddy" : "success-senior";
      form.style.display = "none";
      const success = document.getElementById(successId);
      if (success) {
        success.classList.add("show");
        success.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };

    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        showSuccess();
      } else {
        const body = await res.json().catch(() => ({}));
        console.error("Formspree error:", body);
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalLabel;
        alert("Sorry — something went wrong sending your sign-up. Please try again.");
      }
    } catch (err) {
      console.error("Network error sending sign-up:", err);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalLabel;
      alert("Sorry — something went wrong sending your sign-up. Please check your connection and try again.");
    }
  });
});
