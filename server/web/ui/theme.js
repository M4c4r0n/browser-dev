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

  function stub(name) {
    return function () { throw new Error(name + ": 未実装 (次コミットで実装)"); };
  }

  window.bdevTheme = { get: get, set: stub("bdevTheme.set") };
  apply();
})();
