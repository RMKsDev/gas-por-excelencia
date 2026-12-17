(function () {
  "use strict";

  var status = document.getElementById("status");
  var form = document.getElementById("login-form");
  var usuario = document.getElementById("usuario");
  var contrasena = document.getElementById("contrasena");
  var toggle = document.getElementById("toggle-password");
  var panel = document.getElementById("panel");
  var statusTimer = null;

  function showStatus(message) {
    if (!status) return;
    status.textContent = message;
    status.classList.add("is-visible");
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(function () {
      status.classList.remove("is-visible");
    }, 5200);
  }

  if (toggle && contrasena) {
    toggle.addEventListener("click", function () {
      var showing = contrasena.type === "text";
      contrasena.type = showing ? "password" : "text";
      toggle.setAttribute("aria-pressed", String(!showing));
      toggle.setAttribute("aria-label", showing ? "Mostrar contraseña" : "Ocultar contraseña");
      contrasena.focus();
    });
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!usuario.value.trim()) {
        showStatus("Escribe tu nombre de usuario para continuar.");
        usuario.focus();
        return;
      }

      if (!contrasena.value) {
        showStatus("Escribe tu contraseña para continuar.");
        contrasena.focus();
        return;
      }

      showStatus("El acceso a Invera Infinity estará disponible muy pronto.");
    });
  }

  document.querySelectorAll("[data-pending]").forEach(function (element) {
    element.addEventListener("click", function (event) {
      event.preventDefault();
      showStatus(element.getAttribute("data-pending"));
    });
  });

  var finePointer = window.matchMedia("(pointer: fine)");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (panel && finePointer.matches && !reducedMotion.matches) {
    panel.addEventListener("mousemove", function (event) {
      var rect = panel.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      panel.style.transform =
        "perspective(1100px) rotateY(" + (x * 3.2).toFixed(2) + "deg) rotateX(" + (-y * 3.2).toFixed(2) + "deg) translateY(-2px)";
    });

    panel.addEventListener("mouseleave", function () {
      panel.style.transform = "";
    });
  }
})();
