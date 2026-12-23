const dialog = document.getElementById('roster');
const board = document.getElementById('roster-board');
const scroll = document.getElementById('roster-scroll');
const tip = document.getElementById('roster-tip');
const open = document.getElementById('open-roster');
const close = document.getElementById('close-roster');

export const recommendations = new Map();
let flags;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// The EDG board is one texture. Reuse its original cells as sprites on narrow screens.
export function setBoardSprite(node, [x, y]) {
  node.style.setProperty('--sx', -x + 'px');
  node.style.setProperty('--sy', -y + 'px');
}

function splitGuide(sections) {
  const guide = { overview: [], story: '', features: [], quote: '' };
  for (const section of sections) {
    const [heading, ...lines] = section;
    if (heading === '背景故事：') guide.story = lines.map(line => line.trim()).join('\n');
    else if (heading === '特色：') guide.features = lines.map(line => line.trim());
    else if (heading.startsWith('「')) guide.quote = heading;
    else guide.overview.push(section);
  }
  return guide;
}

export function renderOverview(node, overview) {
  node.replaceChildren();
  for (const [heading, ...lines] of overview) {
    if (heading.startsWith('上手难度')) {
      const info = element('div', 'guide-info');
      for (const line of [heading, ...lines]) {
        const split = line.indexOf('：') + 1;
        const row = element('p', line.startsWith('特殊提示') ? 'warning' : '', line.slice(0, split));
        row.append(element('span', '', line.slice(split)));
        info.append(row);
      }
      node.append(info);
    } else {
      const row = element('div', 'guide-flags', heading);
      for (const line of lines) {
        const entry = line.trim();
        const flag = element('span', '', entry.slice(4));
        flag.style.setProperty('--flag-x', -20 * flags[entry.slice(1, 4)] + 'px');
        row.append(flag);
      }
      node.append(row);
    }
  }
}

function showTip(button, item) {
  const header = element('header');
  const crest = element('div', 'roster-crest');
  setBoardSprite(crest, item.slot);
  const title = element('strong', '', item.name);
  header.append(crest, title);
  const guide = element('div', 'guide');
  if (item.sections) {
    header.append(element('span', item.status === 'beta' ? 'beta' : 'released', item.message));
    const { overview, story, features, quote } = item.guide;
    renderOverview(guide, overview);
    if (story) guide.append(element('h3', '', '背景故事：'), element('p', '', story));
    if (features.length) {
      const list = element('ul');
      for (const text of features) list.append(element('li', '', text));
      guide.append(element('h3', '', '特色：'), list);
    }
    if (quote) guide.append(element('blockquote', '', quote));
    tip.replaceChildren(header, guide);
  } else {
    title.append(element('span', 'pending', item.message));
    tip.replaceChildren(header);
  }
  tip.hidden = false;
  tip.scrollTop = 0;
  const rect = button.getBoundingClientRect();
  const right = rect.left + rect.width / 2 < innerWidth / 2;
  const middle = innerWidth / 2;
  const edge = item.sections ? (right ? Math.max(middle, rect.right) : Math.min(middle, rect.left))
    : (right ? rect.right : rect.left);
  const x = right ? edge + 6 : edge - tip.offsetWidth - 6;
  const y = ((item.sections ? innerHeight : rect.top + rect.bottom) - tip.offsetHeight) / 2;
  tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, x)) + 'px';
  tip.style.top = Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, y)) + 'px';
}

function hideTip() {
  tip.hidden = true;
}

function shield(item, select) {
  const button = element('button', 'roster-shield');
  button.type = 'button';
  button.dataset.tag = item.tag;
  button.setAttribute('aria-describedby', 'roster-tip');
  const [x, y] = item.slot;
  button.style.left = x / 1337 * 100 + '%';
  button.style.top = y / 958 * 100 + '%';
  setBoardSprite(button, item.slot);
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') showTip(button, item);
  });
  button.addEventListener('pointerleave', hideTip);
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) showTip(button, item);
  });
  button.addEventListener('blur', hideTip);
  button.addEventListener('click', () => {
    dialog.close();
    select(item);
  });
  return button;
}

export function rosterLanguage(english, nameFor) {
  const title = english ? 'Recommended nations' : '推荐国列表';
  dialog.setAttribute('aria-label', title);
  open.querySelector('img').alt = english ? 'View recommended nations' : '查看推荐国列表';
  open.title = english ? 'Hover over a shield for details. Click to center on its capital.'
    : '将鼠标悬停在盾徽上，查看推荐国介绍。单击定位首都。';
  close.title = english ? 'Close recommended nations' : '关闭推荐国列表';
  close.setAttribute('aria-label', close.title);
  for (const button of board.querySelectorAll('button')) {
    const item = recommendations.get(button.dataset.tag);
    const label = english ? nameFor(item) + ' · ' + item.name : item.name;
    button.setAttribute('aria-label', label);
  }
}

export function bindRoster(data, select) {
  flags = data.flags;
  for (const { author, countries } of data.authors) {
    const group = element('section', 'roster-group');
    group.setAttribute('aria-label', author);
    const portrait = element('div', 'roster-author');
    const [x, y] = countries[0].slot;
    setBoardSprite(portrait, [x - 200, (y + countries.at(-1).slot[1]) / 2]);
    group.append(portrait);
    for (const item of countries) {
      if (item.sections) item.guide = splitGuide(item.sections);
      recommendations.set(item.tag, item);
      group.append(shield(item, select));
    }
    board.append(group);
  }
  open.disabled = false;
  open.addEventListener('click', () => dialog.showModal());
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', hideTip);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  scroll.addEventListener('scroll', () => {
    const focused = document.activeElement;
    if (focused.matches('.roster-shield:focus-visible')) {
      showTip(focused, recommendations.get(focused.dataset.tag));
    } else hideTip();
  });
  // A long description stays readable even when the pointer cannot enter the tooltip.
  dialog.addEventListener('wheel', event => {
    if (tip.hidden || tip.scrollHeight <= tip.clientHeight) return;
    const before = tip.scrollTop;
    tip.scrollTop += event.deltaY * (event.deltaMode ? 18 : 1);
    if (before !== tip.scrollTop) event.preventDefault();
  }, { passive: false });
  dialog.addEventListener('keydown', event => {
    if (tip.hidden || !['PageDown', 'PageUp'].includes(event.key)) return;
    event.preventDefault();
    tip.scrollTop += (event.key === 'PageDown' ? 1 : -1) * tip.clientHeight * .85;
  });
  window.addEventListener('resize', hideTip);
}
