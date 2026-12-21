const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const theme = $('#theme');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setTheme(light) {
  root.classList.toggle('light', light);
  theme.setAttribute('aria-label', light ? '切换到深色模式' : '切换到浅色模式');
}
try { setTheme(localStorage.getItem('theme') === 'light'); } catch {}
theme.onclick = () => {
  const light = !root.classList.contains('light');
  setTheme(light);
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch {}
};

const menu = $('#menu');
const nav = $('#nav');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

// Only observe section boundaries. No animation loop or continuous layout reads.
const sections = [...nav.querySelectorAll('a')].map(link => ({
  link, section: link.hash === '#home' ? $('.hero') : $(link.hash)
}));
function highlight() {
  const current = sections.filter(({section}) => section.getBoundingClientRect().top <= innerHeight * .36).pop();
  const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 1;
  const requested = sections.find(({link,section}) =>
    link.hash === location.hash && section.getBoundingClientRect().top >= 0
  );
  const active = atEnd ? requested || sections.at(-1) : current || sections[0];
  for (const item of sections) {
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
let observer;
function trackSections() {
  observer?.disconnect();
  observer = new IntersectionObserver(highlight, {rootMargin: '0px 0px -' + Math.floor(innerHeight * .65) + 'px 0px'});
  sections.forEach(({section}) => observer.observe(section));
}
trackSections();
window.addEventListener('resize', trackSections);
new IntersectionObserver(highlight, {threshold: 1}).observe($('footer'));
window.addEventListener('scrollend', highlight);

let artIndex = 0;
const flux = $('#flux');
const firstArt = flux.srcset;
document.querySelectorAll('[data-step]').forEach(button => {
  button.onclick = () => {
    artIndex = (artIndex + Number(button.dataset.step) + 3) % 3;
    flux.src = 'assets/preview/flux-' + artIndex + '.webp';
    flux.srcset = artIndex === 0 ? firstArt : '';
    $('.art-controls b').textContent = '0' + (artIndex + 1);
    if (!reducedMotion.matches) flux.animate([{opacity: .45}, {opacity: 1}], {duration: 330});
  };
});

const extra = $('#extra');
const more = $('#more');
function showAll(open) {
  extra.hidden = !open;
  more.setAttribute('aria-expanded', open);
  $('#more span').textContent = open ? '收起作品' : '全部作品 (8)';
}
more.onclick = () => showAll(extra.hidden);

const player = $('#player');
const video = $('video');
document.querySelectorAll('.project').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    $('#video-title').textContent = link.querySelector('h3').textContent;
    $('.player-footer p').textContent = link.dataset.description;
    $('.player-footer a').hidden = link.id !== 'ff7-rendering-comparison';
    video.poster = link.querySelector('img').src;
    video.src = link.href;
    player.showModal();
    video.play().catch(error => {
      if (error.name === 'NotSupportedError') $('.player-footer p').textContent = '视频加载失败，请检查网络后重试。';
    });
  });
});
$('.player-header button').onclick = () => player.close();
player.onclick = event => {
  if (event.target === player) player.close();
};
player.onclose = () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
};

const article = $('.note-article');
const collapse = $('#collapse');
function showNotes(open) {
  article.hidden = !open;
  collapse.setAttribute('aria-expanded', open);
  collapse.textContent = open ? '收起全文' : '展开全文';
}
collapse.onclick = () => {
  showNotes(article.hidden);
  if (article.hidden && article.contains(document.getElementById(location.hash.slice(1)))) {
    history.replaceState(null, '', '#notes');
  }
};
function reveal(hash, jump = false) {
  const target = document.getElementById(hash.slice(1));
  if (article.hidden && article.contains(target)) showNotes(true);
  else if (extra.hidden && extra.contains(target)) showAll(true);
  else return;
  // The browser skips fragment navigation while the destination is hidden.
  if (jump) target.scrollIntoView({behavior: 'instant'});
}
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', () => reveal(link.hash));
});
showNotes(false);
reveal(location.hash, true);
window.addEventListener('hashchange', () => {
  reveal(location.hash, true);
  highlight();
});

$('#year').textContent = new Date().getFullYear();
let clearNotice;
$('#copy').onclick = async () => {
  const email = $('[href^="mailto:"]');
  const status = $('.contacts span');
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = '已复制';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    status.textContent = document.execCommand('copy') ? '已复制' : '请手动复制';
  }
  clearTimeout(clearNotice);
  clearNotice = setTimeout(() => status.textContent = '', 2200);
};
