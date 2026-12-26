const dialog = document.getElementById('roster');
const board = document.getElementById('roster-board');
const scroll = document.getElementById('roster-scroll');
const tip = document.getElementById('roster-tip');
const open = document.getElementById('open-roster');
const close = document.getElementById('close-roster');

export const recommendations = new Map();
let flags, words, english;

export function guideFor(tag) {
  const item = recommendations.get(tag);
  return english && item?.en ? item.en : item;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Reuse the original board cells on narrow screens and for translated labels.
function setBoardSprite(node, [x, y]) {
  node.style.setProperty('--sx', -x + 'px');
  node.style.setProperty('--sy', -y + 'px');
}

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
  const difficultyNames = english ? ['Very Easy', 'Easy', 'Normal', 'Hard', 'Very Hard']
    : ['极易', '简单', '中等', '较难', '极难'];
  const row = element('div', 'difficulty-row', english ? 'Difficulty: ' : '上手难度：');
  const bar = element('div', 'difficulty-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', difficultyNames[item.difficulty - 1] + ' (' + item.difficulty + '/5)');
  difficultyNames.forEach((name, index) => {
    const segment = element('span', index + 1 === item.difficulty ? 'current' : '', name);
    bar.append(segment);
  });
  row.append(bar);
  const labels = element('p', '', english ? 'Playstyle: ' : '玩法标签：');
  labels.append(element('span', 'guide-labels', item.labels.join(english ? ', ' : '、')));
  node.append(row, labels);

  if (item.formables && Object.keys(item.formables).length) {
    const forms = element('div', 'guide-flags', english ? 'Formable nations:' : '可成立国家：');
    for (const [tag, name] of Object.entries(item.formables)) forms.append(flagLabel(tag, name));
    node.append(forms);
  }
  if (item.tip) {
    const tip = element('p', 'warning', english ? 'Note: ' : '特殊提示：');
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
  node.textContent = ending ? (english ? '“' + ending.quote + '”' : '「' + ending.quote + '」') : '';
  node.title = ending?.credit || '';
}

function showTip(button) {
  const item = guideFor(button.dataset.tag);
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
  const beta = item.status === 'beta';
  const message = beta ? words.publicTesting : words.recommendation(item.version);
  header.append(element('span', beta ? 'beta' : 'released', message));
  const guide = element('div', 'guide');
  const overview = element('div', 'guide-info');
  renderOverview(overview, item);
  const list = element('ul');
  for (const text of item.features) list.append(element('li', '', text));
  const quote = element('blockquote');
  renderEnding(quote, item.ending);
  const suffix = english ? '' : '：';
  guide.append(element('h3', '', words.overview + suffix), overview,
    element('h3', '', words.background + suffix), element('p', '', item.story),
    element('h3', '', words.features + suffix), list, quote);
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
    if (event.pointerType !== 'touch') showTip(button);
  });
  button.addEventListener('pointerleave', hideTip);
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) showTip(button);
  });
  button.addEventListener('blur', hideTip);
  button.addEventListener('click', () => {
    dialog.close();
    select(item);
  });
  return button;
}

export function rosterLanguage(language, copy) {
  english = language === 'en';
  words = copy;
  const title = english ? 'Recommended nations' : '推荐国列表';
  dialog.setAttribute('aria-label', title);
  open.querySelector('img').alt = english ? 'View recommended nations' : '查看推荐国列表';
  open.title = english ? 'Hover over a shield for details. Click to center on its capital.'
    : '将鼠标悬停在盾徽上，查看推荐国介绍。单击定位首都。';
  close.title = english ? 'Close recommended nations' : '关闭推荐国列表';
  close.setAttribute('aria-label', close.title);
  for (const group of board.children) {
    group.setAttribute('aria-label', group.dataset[language]);
    for (const button of group.querySelectorAll('button')) {
      const item = guideFor(button.dataset.tag);
      const slot = button.parentElement;
      slot.dataset.label = item.groupName || item.name;
      slot.classList.toggle('long-name', slot.dataset.label.length > 4);
      button.setAttribute('aria-label', item.groupName ? item.groupName + ' · ' + item.name : item.name);
    }
  }
}

export function bindRoster(data, translation, select) {
  flags = data.flags;
  const translations = new Map();
  for (const { author, countries } of translation?.authors || []) {
    for (const item of countries) translations.set(item.tag, { ...item, author });
  }
  for (const { author, countries } of data.authors) {
    const group = element('section', 'roster-group');
    group.dataset.zh = author;
    group.dataset.en = translations.get(countries[0].tag)?.author || author;
    const portrait = element('div', 'roster-author');
    portrait.dataset.label = group.dataset.en;
    const [x, y] = countries[0].slot;
    setBoardSprite(portrait, [x - 200, (y + countries.at(-1).slot[1]) / 2]);
    group.append(portrait);
    for (const item of countries) {
      const slot = element('div', 'roster-slot');
      const [left, top] = item.slot;
      slot.style.setProperty('--left', left / 1337 * 100 + '%');
      slot.style.setProperty('--top', top / 958 * 100 + '%');
      const translated = translations.get(item.tag);
      setBoardSprite(slot, item.slot);
      if (item.members) slot.classList.add('shared');
      for (const [tag, name] of Object.entries(item.members || { [item.tag]: item.name })) {
        const entry = {
          ...item, tag, name, city: data.cities[tag], groupName: item.members && item.name, lang: 'zh-CN',
        };
        if (translated) {
          entry.en = {
            ...translated, tag, slot: item.slot, lang: 'en',
            difficulty: item.difficulty, version: item.version, status: item.status,
            name: translated.members?.[tag] || translated.name,
            groupName: translated.members && translated.name,
          };
        }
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
      showTip(focused);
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
