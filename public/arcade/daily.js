// Keep the selected edition stable during play, including across midnight.
window.dailyEdition = function (path) {
  const pt = path.startsWith('/pt/');
  const current = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const input = new URLSearchParams(location.search).get('day');
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(input) && Number.isFinite(Date.parse(input))
    && new Date(input).toISOString().slice(0,10) === input;
  const day = valid ? input : current();
  const isToday = () => day === current();
  document.addEventListener('DOMContentLoaded', () => {
    const banner = document.createElement('a');
    banner.href = path;
    banner.target = '_top';
    banner.style.cssText = 'position:fixed;top:4px;right:4px;z-index:1000;padding:8px;border-radius:8px;background:#352659;color:#fff;font:600 14px system-ui';
    banner.textContent = day + (pt ? ' · Jogar o de hoje →' : ' · Play today’s →');
    const embedded = parent !== window && location.origin === document.referrer.split('/').slice(0,3).join('/');
    const check = () => {
      banner.hidden = embedded || isToday();
      if (embedded) parent.postMessage({ type:'edition', day, current:isToday() }, location.origin);
    };
    check();
    document.body.append(banner);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    setInterval(check, 15000);
  });
  async function share(message, button, copied) {
    const text = message + '\n' + location.origin + path + '?day=' + day;
    if (navigator.share) {
      try { await navigator.share({ text }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = copied;
    } catch {
      const dialog = document.createElement('dialog');
      const field = document.createElement('textarea');
      const close = document.createElement('button');
      field.readOnly = true;
      field.rows = 9;
      field.style.cssText = 'width:min(70vw,340px);display:block;user-select:text';
      field.setAttribute('aria-label', pt ? 'Copie o resultado' : 'Copy your result');
      field.value = text;
      close.textContent = pt ? 'Fechar' : 'Close';
      close.onclick = () => dialog.close();
      dialog.onclose = () => { dialog.remove(); button.focus(); };
      dialog.append(field, close);
      document.body.append(dialog);
      dialog.showModal();
      field.select();
    }
  }
  return { day, isToday, share };
};
