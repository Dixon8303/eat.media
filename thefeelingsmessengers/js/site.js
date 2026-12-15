(function () {
  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Forms: send in the background and show a thank-you message on this page.
  // Without JavaScript the form still posts normally to the form service.
  document.querySelectorAll('form[data-async]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.URLSearchParams) return;
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var msg = form.querySelector('.form-msg');
      var submit = form.querySelector('button[type=submit]');
      var kind = form.getAttribute('data-async');
      var done = document.querySelector('.form-done[data-done="' + kind + '"]');
      if (submit) submit.disabled = true;
      if (msg) msg.textContent = 'Sending...';
      var body = new URLSearchParams(new FormData(form)).toString();
      fetch(form.getAttribute('action'), {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      }).then(function () {
        form.hidden = true;
        // every form of this kind on the page gets the same thank-you
        document.querySelectorAll('form[data-async="' + kind + '"]').forEach(function (f) { f.hidden = true; });
        document.querySelectorAll('.form-done[data-done="' + kind + '"]').forEach(function (d) { d.hidden = false; });
        if (done) { done.focus(); }
      }).catch(function () {
        if (submit) submit.disabled = false;
        if (msg) msg.textContent = 'Something went wrong. Please check your connection and try again.';
      });
    });
  });
})();
