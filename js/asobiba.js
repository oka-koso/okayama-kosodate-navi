(() => {
  const form = document.getElementById('play-filter');
  const ward = document.getElementById('play-ward');
  const amenity = document.getElementById('play-amenity');
  const empty = document.getElementById('play-empty');
  const query = document.getElementById('play-query');
  const status = document.getElementById('play-count');
  if (!form || !ward || !amenity || !query || !status || !empty) return;
  const spots = [...document.querySelectorAll('[data-play-spot]')];
  const groups = [...document.querySelectorAll('[data-play-group]')];
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
  const names = new Map(spots.map(spot => [spot, normalize(spot.querySelector('h3').textContent)]));
  function update() {
    const name = normalize(query.value);
    let count = 0;
    spots.forEach(spot => {
      const region = ward.value;
      const allowedWard = !region || (region === 'city' || region === 'outside' ? spot.dataset.scope === region : spot.dataset.ward === region);
      const allowedAmenity = !amenity.value || spot.dataset.amenities.split(' ').includes(amenity.value);
      spot.hidden = !allowedWard || !allowedAmenity || (name !== '' && !names.get(spot).includes(name));
      if (!spot.hidden) count += 1;
    });
    groups.forEach(group => { group.hidden = !group.querySelector('[data-play-spot]:not([hidden])'); });
    empty.hidden = count > 0;
    status.textContent = ({city: '岡山市内', outside: '岡山市外'}[ward.value] || ward.value || 'すべてのエリア') + '：' + count + 'か所';
    window.dispatchEvent(new CustomEvent('play:filtered'));
  }
  function revealTarget(hash = location.hash) {
    const target = document.getElementById(hash.slice(1));
    if (target && (target.hidden || target.closest('[data-play-group][hidden]'))) {
      ward.value = '';
      amenity.value = '';
      query.value = '';
      update();
      target.scrollIntoView({block: 'start'});
    }
  }
  form.addEventListener('submit', event => event.preventDefault());
  ward.addEventListener('change', update);
  amenity.addEventListener('change', update);
  query.addEventListener('input', update);
  document.querySelectorAll('.play-main a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => revealTarget(link.hash));
  });
  window.addEventListener('hashchange', () => revealTarget());
  form.hidden = false;
  update();
  revealTarget();
})();
