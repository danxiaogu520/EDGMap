const dialog = document.getElementById('roster');
const board = document.getElementById('roster-board');
const scroll = document.getElementById('roster-scroll');
const tip = document.getElementById('roster-tip');
const open = document.getElementById('open-roster');
const close = document.getElementById('close-roster');

export const recommendations = new Map();
export const guideHeadings = { overview: '国家概览', background: '背景故事', features: '特色内容' };
let flags;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// The EDG board is one texture. Reuse its original cells as sprites on narrow screens.
function setBoardSprite(node, [x, y]) {
  node.style.setProperty('--sx', -x + 'px');
  node.style.setProperty('--sy', -y + 'px');
}

const difficultyNames = ['极易', '简单', '中等', '较难', '极难'];

function flagLabel(tag, name) {
  const label = element('span', 'guide-flag');
  for (const part of name.split('/')) {
    if (label.hasChildNodes()) label.append('/', element('wbr'));
    label.append(part);
  }
  label.style.setProperty('--flag-x', -20 * flags[tag] + 'px');
  return label;
}

export function renderOverview(node, item) {
  node.replaceChildren();
  if (!item) return;
  const row = element('div', 'difficulty-row', '上手难度：');
  const bar = element('div', 'difficulty-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', difficultyNames[item.difficulty - 1] + '（' + item.difficulty + '/5）');
  difficultyNames.forEach((name, index) => {
    const segment = element('span', index + 1 === item.difficulty ? 'current' : '', name);
    bar.append(segment);
  });
  row.append(bar);
  const labels = element('p', '', '玩法标签：');
  labels.append(element('span', 'guide-labels', item.labels.join('、')));
  node.append(row, labels);

  if (item.formables && Object.keys(item.formables).length) {
    const forms = element('div', 'guide-flags', '可成立国家：');
    for (const [tag, name] of Object.entries(item.formables)) forms.append(flagLabel(tag, name));
    node.append(forms);
  }
  if (item.tip) {
    const tip = element('p', 'warning', '特殊提示：');
    let start = 0;
    for (const match of item.tip.matchAll(/【([A-Z0-9]{3})\|([^【】|]+)】/g)) {
      tip.append(item.tip.slice(start, match.index), flagLabel(match[1], match[2]));
      start = match.index + match[0].length;
    }
    tip.append(item.tip.slice(start));
    node.append(tip);
  }
}

export function renderEnding(node, ending) {
  node.hidden = !ending;
  node.textContent = ending ? '「' + ending.quote + '」' : '';
  node.title = ending?.credit || '';
}

function showTip(button, item) {
  const header = element('header');
  if (item.members) {
    const title = element('strong', 'member-title');
    for (const [tag, name] of Object.entries(item.members)) {
      if (title.childElementCount) title.append(' / ');
      const member = element('span');
      const crest = element('img');
      crest.alt = '';
      crest.src = 'data/flags/' + tag + '.webp';
      member.append(crest, name);
      title.append(member);
    }
    header.append(title);
  } else {
    const crest = element('div', 'roster-crest');
    setBoardSprite(crest, item.slot);
    header.append(crest, element('strong', '', item.name));
  }
  header.append(element('span', item.status === 'beta' ? 'beta' : 'released', item.message));
  const guide = element('div', 'guide');
  const overview = element('div', 'guide-info');
  renderOverview(overview, item);
  const list = element('ul');
  for (const text of item.features) list.append(element('li', '', text));
  const quote = element('blockquote');
  renderEnding(quote, item.ending);
  guide.append(element('h3', '', guideHeadings.overview + '：'), overview,
    element('h3', '', guideHeadings.background + '：'), element('p', '', item.story),
    element('h3', '', guideHeadings.features + '：'), list, quote);
  tip.replaceChildren(header, guide);
  tip.hidden = false;
  tip.scrollTop = 0;
  const rect = button.getBoundingClientRect();
  const middle = innerWidth / 2;
  const right = rect.left + rect.width / 2 < middle;
  const x = right ? Math.max(middle, rect.right) + 6 : Math.min(middle, rect.left) - tip.offsetWidth - 6;
  tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, x)) + 'px';
  tip.style.top = Math.max(6, (innerHeight - tip.offsetHeight) / 2) + 'px';
}

function hideTip() {
  tip.hidden = true;
}

function shield(item, select) {
  const button = element('button', 'roster-shield');
  button.type = 'button';
  button.dataset.tag = item.tag;
  button.setAttribute('aria-describedby', 'roster-tip');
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
    const name = english ? nameFor(item) + ' · ' + item.name : item.name;
    button.setAttribute('aria-label', item.groupName ? item.groupName + ' · ' + name : name);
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
      const slot = element('div', 'roster-slot');
      const [left, top] = item.slot;
      slot.style.left = left / 1337 * 100 + '%';
      slot.style.top = top / 958 * 100 + '%';
      slot.dataset.label = item.name;
      if (item.name.length > 4) slot.classList.add('long-name');
      setBoardSprite(slot, item.slot);
      if (item.members) slot.classList.add('shared');
      for (const [tag, name] of Object.entries(item.members || { [item.tag]: item.name })) {
        const entry = {
          ...item, tag, name, city: data.cities[tag], groupName: item.members && item.name,
          message: item.status === 'beta' ? '公开测试中' : '于' + item.version + '版本加入推荐国',
        };
        recommendations.set(tag, entry);
        slot.append(shield(entry, select));
      }
      group.append(slot);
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
