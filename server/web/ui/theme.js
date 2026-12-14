(function () {
  function stub(name) {
    return function () { throw new Error(name + ": 未実装 (次コミットで実装)"); };
  }

  window.bdevTheme = { get: stub("bdevTheme.get"), set: stub("bdevTheme.set") };
})();
