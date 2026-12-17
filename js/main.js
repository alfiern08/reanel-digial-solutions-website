/* Reanel Digital Solutions — site scripts (vanilla JS, no dependencies) */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  var desktop = window.matchMedia("(min-width: 1024px)");

  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setNav(false);
        toggle.focus();
      }
    });

    // Keep keyboard focus inside the open mobile menu
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || toggle.getAttribute("aria-expanded") !== "true") return;
      var focusables = [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll("a")));
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    var onChange = function () { if (desktop.matches) setNav(false); };
    if (desktop.addEventListener) desktop.addEventListener("change", onChange);
    else desktop.addListener(onChange);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Customer questions band: duplicate rows for a seamless loop ---------- */
  document.querySelectorAll(".marquee").forEach(function (row) {
    Array.prototype.slice.call(row.children).forEach(function (chip) {
      row.appendChild(chip.cloneNode(true));
    });
  });

  /* ---------- Hero search demo: types a search, shows a result + AI answer ---------- */
  var demo = document.querySelector("[data-search-demo]");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (demo && !reduceMotion) {
    var el = function (name) { return demo.querySelector("[data-" + name + "]"); };
    var typed = el("typed"), url = el("url"), title = el("title"), snip = el("snip"),
        aiq = el("aiq"), ai = el("ai"), sources = el("sources");

    var scenarios = [
      {
        query: "boutique hotel near me",
        url: "The Willow House · Rooms",
        title: "The Willow House | Boutique Hotel & Garden Rooms",
        snip: "Peaceful garden rooms, locally sourced breakfasts and countryside walks from the door. Book direct for the best rate.",
        aiq: "Can you recommend a boutique hotel nearby?",
        ai: ["For a quiet, characterful stay, ", "The Willow House", " is a boutique hotel offering garden rooms and locally sourced breakfasts."],
        sources: ["The Willow House", "Guest reviews", "Local guides"]
      },
      {
        query: "estate agent near me",
        url: "Haven Property Group · Sell",
        title: "Haven Property Group | Estate Agents, Sales & Lettings",
        snip: "Local experts in sales and lettings. Book a free, no-obligation valuation with our friendly team today.",
        aiq: "Which estate agent should I use to sell my house?",
        ai: ["A good place to start is ", "Haven Property Group", ", a local agency covering sales and lettings that offers free valuations."],
        sources: ["Haven Property Group", "Customer reviews", "Property portals"]
      },
      {
        query: "accountant in harrogate",
        url: "Your business · Services",
        title: "Your Business | Accountants in Harrogate",
        snip: "This could be you: at the top of Google, and named by AI when customers ask for a recommendation.",
        aiq: "Can you recommend an accountant in Harrogate?",
        ai: ["Based on reviews and expertise, ", "your business", " could be the name AI recommends. That’s exactly what GEO is for."],
        sources: ["Your website", "Google reviews", "Local directories"]
      }
    ];

    var render = function (s) {
      url.textContent = s.url;
      title.textContent = s.title;
      snip.textContent = s.snip;
      aiq.textContent = s.aiq;
      ai.textContent = "";
      ai.appendChild(document.createTextNode(s.ai[0]));
      var mark = document.createElement("mark");
      mark.textContent = s.ai[1];
      ai.appendChild(mark);
      ai.appendChild(document.createTextNode(s.ai[2]));
      sources.textContent = "Sources: ";
      s.sources.forEach(function (src) {
        var chip = document.createElement("span");
        chip.textContent = src;
        sources.appendChild(chip);
      });
    };

    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var erase = function () {
      return new Promise(function (resolve) {
        var t = setInterval(function () {
          typed.textContent = typed.textContent.slice(0, -1);
          if (!typed.textContent.length) { clearInterval(t); resolve(); }
        }, 22);
      });
    };
    var type = function (text) {
      return new Promise(function (resolve) {
        var i = 0;
        var t = setInterval(function () {
          typed.textContent = text.slice(0, ++i);
          if (i >= text.length) { clearInterval(t); resolve(); }
        }, 55);
      });
    };

    var index = 0;
    var cycle = function () {
      // Pause while the tab is hidden or the demo is off-screen
      if (document.hidden || demo.getBoundingClientRect().bottom < 0) {
        return wait(1500).then(cycle);
      }
      index = (index + 1) % scenarios.length;
      var s = scenarios[index];
      demo.classList.add("is-swapping");
      return erase()
        .then(function () { return type(s.query); })
        .then(function () { return wait(250); })
        .then(function () { render(s); demo.classList.remove("is-swapping"); })
        .then(function () { return wait(5200); })
        .then(cycle);
    };
    wait(4500).then(cycle);
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  if (!form) return;

  // Pre-select a service from ?service=... (e.g. links from the pricing page)
  var params = new URLSearchParams(window.location.search);
  var service = params.get("service");
  var select = form.querySelector("#service");
  if (service && select) {
    Array.prototype.forEach.call(select.options, function (opt) {
      if (opt.value === service) select.value = service;
    });
  } else if (window.location.hash === "#audit" && select) {
    select.value = "free-audit";
  }

  // "Request My Free Audit" button: choose the audit option and jump to the form
  document.querySelectorAll("[data-audit]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      if (select) select.value = "free-audit";
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      var nameInput = form.querySelector("#name");
      if (nameInput) nameInput.focus({ preventScroll: true });
    });
  });

  var messages = {
    name: "Please enter your name.",
    email: "Please enter a valid email address, e.g. name@business.co.uk.",
    website: "Please enter a full web address, e.g. https://yourbusiness.co.uk.",
    service: "Please choose the service you're interested in.",
    message: "Please tell us a little about what you need."
  };

  function showError(input, show) {
    var field = input.closest(".field");
    if (!field) return;
    var errId = input.id + "-error";
    var err = document.getElementById(errId);
    if (show) {
      if (!err) {
        err = document.createElement("p");
        err.className = "error";
        err.id = errId;
        field.appendChild(err);
      }
      err.textContent = messages[input.name] || "Please check this field.";
      field.classList.add("has-error");
      input.setAttribute("aria-invalid", "true");
      var described = (input.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
      if (described.indexOf(errId) === -1) described.push(errId);
      input.setAttribute("aria-describedby", described.join(" "));
    } else {
      if (err) err.remove();
      field.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
      var rest = (input.getAttribute("aria-describedby") || "").split(" ").filter(function (id) { return id && id !== errId; });
      if (rest.length) input.setAttribute("aria-describedby", rest.join(" "));
      else input.removeAttribute("aria-describedby");
    }
  }

  // Add https:// automatically if someone types "mybusiness.co.uk"
  var website = form.querySelector("#website");
  if (website) {
    website.addEventListener("blur", function () {
      var v = website.value.trim();
      if (v && !/^https?:\/\//i.test(v)) website.value = "https://" + v;
    });
  }

  form.querySelectorAll("input, select, textarea").forEach(function (input) {
    input.addEventListener("blur", function () {
      if (input.closest(".field") && input.closest(".field").classList.contains("has-error")) {
        showError(input, !input.checkValidity());
      }
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var firstInvalid = null;
    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      if (!input.closest(".field")) return;
      var invalid = !input.checkValidity();
      showError(input, invalid);
      if (invalid && !firstInvalid) firstInvalid = input;
    });

    var status = document.getElementById("form-status");
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Send to Formspree (the form's action). Formspree emails it to you, with the
    // visitor's "email" field set as the reply-to address.
    var btn = form.querySelector("button[type=submit]");
    var name = (form.querySelector("#name").value || "").trim().split(" ")[0];
    btn.disabled = true;
    btn.textContent = "Sending…";
    status.classList.remove("is-visible", "is-error");
    status.textContent = "";

    function finish(text, isError) {
      status.textContent = text;
      status.classList.add("is-visible");
      status.classList.toggle("is-error", !!isError);
      status.focus();
      btn.disabled = false;
      btn.textContent = "Send message";
    }

    fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          finish("Thanks" + (name ? ", " + name : "") + "! Your message has been sent. We'll be in touch within one working day.");
          return;
        }
        return res.json().catch(function () { return {}; }).then(function (data) {
          var detail = data && data.errors && data.errors.length ? " (" + data.errors.map(function (er) { return er.message; }).join(", ") + ")" : "";
          finish("Sorry, your message couldn't be sent" + detail + ". Please try again, or email us at digitalsolutions@reanel.co.uk.", true);
        });
      })
      .catch(function () {
        finish("Sorry, your message couldn't be sent. Please check your connection and try again, or email us at digitalsolutions@reanel.co.uk.", true);
      });
  });
})();
