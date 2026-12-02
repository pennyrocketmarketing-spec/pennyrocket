(function () {
  if (window.__pennyrocketWidget) return;
  window.__pennyrocketWidget = true;
  var script = document.currentScript;
  if (!script) {
    var scripts = document.querySelectorAll("script[src*='widget.js']");
    script = scripts[scripts.length - 1];
  }
  if (!script) return;
  var origin = new URL(script.src, window.location.href).origin;
  var id = script.getAttribute("data-receptionist") || "";
  var color = script.getAttribute("data-color") || "#1450E0";
  var button = document.createElement("button");
  button.type = "button";
  button.textContent = "Talk to us";
  button.setAttribute("aria-label", "Talk to the PennyRocket receptionist");
  button.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483000;border:0;border-radius:999px;background:" + color + ";color:#fff;font:600 14px/1.2 sans-serif;padding:14px 18px;box-shadow:0 12px 30px rgba(20,80,224,.35);cursor:pointer;";
  var panel = document.createElement("div");
  panel.style.cssText = "position:fixed;right:20px;bottom:76px;width:min(400px,calc(100vw - 24px));height:min(680px,calc(100vh - 110px));z-index:2147483000;display:none;background:#fff;border-radius:28px;overflow:hidden;box-shadow:0 24px 60px rgba(0,22,77,.25);";
  var frame = document.createElement("iframe");
  frame.title = "PennyRocket receptionist";
  frame.src = origin + "/embed?id=" + encodeURIComponent(id);
  frame.style.cssText = "width:100%;height:100%;border:0;";
  panel.appendChild(frame);
  button.addEventListener("click", function () {
    var open = panel.style.display === "block";
    panel.style.display = open ? "none" : "block";
    button.textContent = open ? "Talk to us" : "Close";
  });
  document.body.appendChild(panel);
  document.body.appendChild(button);
})();
