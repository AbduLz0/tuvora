const $ = (id) => document.getElementById(id);
const put = () => {
  save('settings');
  draw();
};
function draw() {
  const s = S.settings;
  for (const [k, v] of Object.entries(themeVars(themeNow()))) document.documentElement.style.setProperty(k, v);
  $('on').checked = s.on;
  $('slop').textContent = s.noSlop ? 'Slop is disabled. Undo' : 'Disable SLOP!!!';
  $('slop').setAttribute('aria-pressed', s.noSlop);
  $('slop').onclick = () => {
    s.noSlop = !s.noSlop;
    put();
  };
  $('themes').replaceChildren(
    ...Object.entries(THEMES).map(([k, t]) =>
      h(
        'button',
        {
          'aria-pressed': String(k === s.theme),
          onclick: () => {
            s.theme = k;
            put();
          },
        },
        h('i', { style: `background:${t.bg};--c:${t.accent};--r:${Math.min(8, t.radius / 2)}px` }),
        t.name,
      ),
    ),
  );
  const row = (label, on, fn) =>
    h(
      'label',
      { class: 'f' },
      h('span', {}, label),
      h('input', {
        type: 'checkbox',
        class: 'sw',
        checked: on,
        onchange: (e) => {
          fn(e.target.checked);
          put();
        },
      }),
    );
  const show = (k, n) =>
      row(n, !s.hiddenSections.includes(k), (on) => {
        s.hiddenSections = on ? s.hiddenSections.filter((x) => x !== k) : [...s.hiddenSections, k];
      }),
    flag = (k, n) =>
      row(n, s[k], (on) => {
        s[k] = on;
      });
  $('opts').replaceChildren(
    show('pins', 'Pinned on Home'),
    show('continue', 'Continue watching on Home'),
    show('feed', 'For you on Home'),
    flag('hideShorts', 'Hide Shorts'),
    flag('hideWatched', 'Hide watched videos'),
    flag('autoFloat', 'Float video on scroll'),
  );
}
loadState().then(() => {
  draw();
  $('on').onchange = (e) => {
    S.settings.on = e.target.checked;
    put();
  };
});
$('studio').onclick = async () => {
  try {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(t.id, 'studio');
    close();
  } catch {
    $('hint').hidden = false;
  }
};
