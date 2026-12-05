(() => {
  const form = document.getElementById('play-filter');
  const ward = document.getElementById('play-ward');
  const status = document.getElementById('play-count');
  if (!form || !ward || !status) return;
  const spots = [...document.querySelectorAll('[data-play-spot]')];
  const groups = [...document.querySelectorAll('[data-play-group]')];
  function update() {
    let count = 0;
    spots.forEach(spot => {
      spot.hidden = Boolean(ward.value && spot.dataset.ward !== ward.value);
      if (!spot.hidden) count += 1;
    });
    groups.forEach(group => { group.hidden = !group.querySelector('[data-play-spot]:not([hidden])'); });
    status.textContent = (ward.value || '岡山市全域') + '：' + count + 'か所';
  }
  function revealTarget(hash = location.hash) {
    const target = document.getElementById(hash.slice(1));
    if (target && (target.hidden || target.closest('[data-play-group][hidden]'))) {
      ward.value = '';
      update();
      target.scrollIntoView({block: 'start'});
    }
  }
  form.addEventListener('submit', event => event.preventDefault());
  ward.addEventListener('change', update);
  document.querySelectorAll('.play-main a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => revealTarget(link.hash));
  });
  window.addEventListener('hashchange', () => revealTarget());
  form.hidden = false;
  update();
  revealTarget();
})();
