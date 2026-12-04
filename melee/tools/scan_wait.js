new Promise(function (r) { var g = 0; var t = setInterval(function () { if (window.__SCAN || g++ > 80) { clearInterval(t); r(window.__SCAN || 'TIMEOUT'); } }, 100); })
