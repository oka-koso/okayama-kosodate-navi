(() => {
  const box = document.getElementById('play-map-view');
  const panel = document.getElementById('play-map-panel');
  const status = document.getElementById('play-map-status');
  const fallback = document.getElementById('play-map-fallback');
  if (!box || !panel || !status || !fallback) return;
  const cards = [...document.querySelectorAll('[data-play-spot]')];
  const fromCards = new Map(cards.map(card => [card.id, card]));
  if (!window.L) { status.textContent = '地図を読み込めませんでした。下の施設一覧から個別ページを開けます。'; return; }
  fetch('data/asobiba-locations.json', {credentials: 'same-origin'})
    .then(r => { if (!r.ok) throw new Error('location response'); return r.json(); })
    .then(data => {
      const points = Array.isArray(data.points) ? data.points.filter(p =>
        p && fromCards.has(p.id) && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
        p.lat > 34.1 && p.lat < 35.5 && p.lon > 133.1 && p.lon < 134.7) : [];
      if (!points.length) { status.textContent = 'この地図に表示できる地点はまだありません。施設一覧をご利用ください。'; return; }
      const L = window.L;
      box.hidden = false;
      const map = L.map(box, {scrollWheelZoom: false, zoomControl: true}).setView([34.74, 133.87], 9);
      let consecutiveErrors = 0;
      const base = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        minZoom: 5,maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).addTo(map);
      base.on('tileload', () => { consecutiveErrors = 0; fallback.hidden = true; });
      base.on('tileerror', () => { if (++consecutiveErrors >= 3) fallback.hidden = false; });
      const active = L.layerGroup().addTo(map);
      let markers = new Map();
      function addText(root, type, value, cls) {
        const element = document.createElement(type);
        element.textContent = value;
        if (cls) element.className = cls;
        root.append(element);
        return element;
      }
      const glyph = {
        outdoor: '<path d="m14 7-4 5h2l-3 4h4v2h2v-2h4l-3-4h2Z" fill="#fff"/>',
        indoor: '<path d="m9 12 5-4 5 4v5h-4v-3h-2v3H9Z" fill="#fff"/>',
        leisure: '<path d="m14 7 1.7 3.5 3.9.6-2.8 2.7.7 3.9-3.5-1.8-3.5 1.8.7-3.9-2.8-2.7 3.9-.6Z" fill="#fff"/>'
      };
      function pin(group) {
        const card = fromCards.get(group[0].id);
        const section = card.closest('[data-play-group]')?.id;
        const type = group.length > 1 ? 'group' : (Object.hasOwn(glyph, section) ? section : 'outdoor');
        const inner = type === 'group'
          ? '<text x="14" y="16" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">' + group.length + '</text>'
          : glyph[type];
        return L.divIcon({className: 'play-pin-icon play-pin-icon--' + type, iconSize: [30,36], iconAnchor: [15,34],
          popupAnchor: [0,-28],
          html: '<svg viewBox="0 0 28 34" aria-hidden="true" focusable="false"><path d="M14 32.5C11.6 29 2 20.8 2 13.7a12 12 0 0 1 24 0C26 20.8 16.4 29 14 32.5Z" fill="currentColor" stroke="white" stroke-width="2"/>' + inner + '</svg>'});
      }
      function render() {
        active.clearLayers();
        markers = new Map();
        const shown = points.filter(p => !fromCards.get(p.id).hidden);
        const current = cards.filter(card => !card.hidden).length;
        const grouped = new Map();
        shown.forEach(p => {
          const key = p.lat.toFixed(5) + ':' + p.lon.toFixed(5);
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key).push(p);
        });
        grouped.forEach(group => {
          const popup = document.createElement('div');
          popup.className = 'play-popup';
          for (const p of group) {
            const card = fromCards.get(p.id);
            const name = card.querySelector('h3').textContent;
            const row = document.createElement('div');
            addText(row, 'strong', name);
            if (p.precision === 'address') addText(row, 'p', '公表住所付近（入口の位置とは異なる場合があります）');
            else if (p.note) addText(row, 'p', p.note);
            const link = addText(row, 'a', '個別ページを開く →');
            link.href = card.querySelector('[data-spot-detail]').getAttribute('href');
            popup.append(row);
          }
          const title = group.map(p => fromCards.get(p.id).querySelector('h3').textContent).join('／');
          const icon = pin(group);
          const marker = L.marker([group[0].lat, group[0].lon], {icon, title, alt: title, keyboard: true}).addTo(active).bindPopup(popup);
          marker.getElement()?.setAttribute('aria-label', title);
          group.forEach(p => markers.set(p.id, marker));
        });
        const missing = current - shown.length;
        status.textContent = shown.length + '施設を地図に表示' + (missing ? '（地点未確認の' + missing + '施設は一覧にのみ表示）' : '') + '。';
        if (shown.length) map.fitBounds(shown.map(p => [p.lat,p.lon]), {padding: [28,28], maxZoom: 13});
      }
      points.forEach(p => {
        const card = fromCards.get(p.id);
        const link = document.createElement('a');
        link.href = '#play-map-panel';
        link.textContent = 'この施設を地図で見る';
        link.addEventListener('click', () => {
          const marker = markers.get(p.id);
          if (marker) { map.setView([p.lat,p.lon], 15); marker.openPopup(); }
        });
        card.querySelector('.play-card-details')?.append(link);
      });
      window.addEventListener('play:filtered', render);
      document.getElementById('play-map-reset')?.addEventListener('click', render);
      render();
    })
    .catch(() => { status.textContent = '地図を読み込めませんでした。下の施設一覧から個別ページを開けます。'; });
})();
