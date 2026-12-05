(() => {
  const link = document.getElementById('guide-next-deadline');
  if (!link || !window.OKNAvailability) return;
  fetch('data/midyear_admission.json', {cache: 'no-cache'}).then(response => {
    if (!response.ok) throw new Error('Unable to load admission data');
    return response.json();
  }).then(data => {
    if (data.check_status === 'failed') return;
    const update = () => {
      const next = window.OKNAvailability.nextDeadline(data);
      if (!next) { link.textContent = '途中入園の締切を見る →'; return; }
      const dt = new Date(next.deadline_iso_jst);
      const date = new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'long',day:'numeric',weekday:'short'}).format(dt);
      const strong = document.createElement('strong');
      strong.textContent = date + ' ' + (next.deadline_time || '17:15') + ' 必着';
      link.replaceChildren(document.createTextNode(next.target_label.replace(/^令和[０-９0-9]+年/, '') + '入園：'), strong, document.createTextNode(' →'));
    };
    update();
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  }).catch(() => {});
})();