// 描画前に色を決めないと一瞬ちらつくので、各ページの <head> で同期的に読み込む。
(function () {
  var THEMES = ["classic"];
  var SCHEMES = ["auto", "light", "dark"];
  var YEAR = 60 * 60 * 24 * 365;
  var osDark = window.matchMedia("(prefers-color-scheme: dark)");

  // 設定を localStorage でなく cookie に置くのは、アプリ (8770) と成果物 (8771) で
  // ポートが違い localStorage は共有されないが、cookie はポートをまたいで共有されるため。
  function readCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? m[1] : "";
  }

  function writeCookie(name, value) {
    document.cookie = name + "=" + value + "; Path=/; Max-Age=" + YEAR + "; SameSite=Lax";
  }

  function get() {
    var theme = readCookie("bdev_theme");
    var scheme = readCookie("bdev_scheme");
    return {
      theme: THEMES.indexOf(theme) >= 0 ? theme : "classic",
      scheme: SCHEMES.indexOf(scheme) >= 0 ? scheme : "auto",
    };
  }

  function apply() {
    var pref = get();
    var root = document.documentElement;
    var scheme = pref.scheme === "auto" ? (osDark.matches ? "dark" : "light") : pref.scheme;
    root.setAttribute("data-theme", pref.theme);
    root.setAttribute("data-scheme", scheme);
  }

  // 成果物のポートの画面は別オリジンで直接触れないので、合図だけ送り、
  // 受け取った側が自分で apply する。
  function tellFrames() {
    for (var i = 0; i < window.frames.length; i++) {
      window.frames[i].postMessage({ bdevTheme: "refresh" }, "*");
    }
  }

  function refresh() {
    apply();
    tellFrames();
  }

  function set(next) {
    var cur = get();
    var theme = next.theme || cur.theme;
    var scheme = next.scheme || cur.scheme;
    writeCookie("bdev_theme", theme);
    writeCookie("bdev_scheme", scheme);
    refresh();
  }

  window.addEventListener("message", function (e) {
    if (e.data && e.data.bdevTheme === "refresh") refresh();
  });
  osDark.addEventListener("change", apply);
  // 別のタブで設定を変えたときは、そのタブに戻ってきた時点で合わせる
  window.addEventListener("focus", apply);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) apply();
  });

  window.bdevTheme = { get: get, set: set, refresh: refresh };
  apply();
})();
