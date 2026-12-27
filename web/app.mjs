import {cards, categories, library, previewVersion, bestCue} from '../lib/search.mjs';
import {clock} from '../plugin/lib/time.mjs';
import sources from '../data/sources.json' with {type:'json'};
import {showScene} from './scene.mjs';
import {edit} from './studio.mjs';
import {$, t, lang, h, link, icon, copy, modal, closeButton} from './ui.mjs';

const {texts, posters, licenses} = JSON.parse($('payload').textContent);
$('payload').remove();
const lib = library(texts);
const filters = {kind:'video'};
const topics = ['cinematic-story','documentary-landscape','fantasy-animation','period-historical',
  'retro','selfie-vlog','boyfriend-pov','fashion-portrait','dance','transitions','multi-shot-reference',
  'asmr','long-form','one-liners','portrait','product'];
let results, limit, editorState, savedScroll = 0;
const query = $('query');
const grid = $('grid');
const editor = $('editor');

function poster(v) {
  return posters[v.id] || v.media?.poster;
}

function drawNav() {
  document.title = t('Muse · 프롬프트 라이브러리','Muse · Prompt library');
  $('heading').textContent = t('프롬프트 라이브러리','Prompt library');
  query.placeholder = t('장면, 촬영 기법, 작가 검색','Search scenes, techniques or creators');
  query.setAttribute('aria-label',query.placeholder);
  $('language').innerHTML = icon('globe',17) + t('EN','한국어');
  $('language').title = t('Switch to English','한국어로 보기');
  $('about').title = t('출처와 이용 조건','Sources & licenses');
  $('about').setAttribute('aria-label',$('about').title);
  $('studio').innerHTML = editor.hidden ? icon('pen',17) + t('프롬프트 다듬기','Refine prompt') :
    icon('left') + t('라이브러리','Library');
  $('kinds').innerHTML = ['video','image'].map(k => '<button data-kind="' + k +
    '" aria-pressed="' + (filters.kind === k) + '">' + (k === 'video' ? icon('film',23) + t('영상','Video') :
      icon('image',23) + t('이미지','Image')) + '<span>' + cards.filter(c => c.kind === k).length + '</span></button>').join('');
  $('preview').nextElementSibling.textContent = t('미리보기만','With preview');
  $('previous').setAttribute('aria-label',t('이전 분류','Previous categories'));
  $('next').setAttribute('aria-label',t('다음 분류','Next categories'));
  $('credits').innerHTML = link(sources.api.site, 'apimodels.app') + link(sources.awesome.site,'Muse AI Generator') +
    '<button class="link">' + t('출처와 이용 조건','Sources & licenses') + '</button>';
  $('credits').querySelector('button').onclick = notice;
  drawCategories();
  drawFilters();
}

function drawCategories() {
  const choices = ['',...topics.filter(k => cards.some(c => c.category === k && c.kind === filters.kind))];
  $('categories').innerHTML = choices.map(k => '<button data-topic="' + k + '" aria-pressed="' +
    ((filters.category || '') === k) + '">' + (k ? t(...categories[k]) : t('전체','All')) + '</button>').join('');
  requestAnimationFrame(arrows);
}

function arrows() {
  const row = $('categories');
  $('previous').hidden = row.scrollLeft < 2;
  $('next').hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
}

function drawFilters() {
  const video = filters.kind === 'video';
  function select(key, label, values) {
    const options = [['', t('전체','Any')], ...values];
    return '<label>' + label + '<select name="' + key + '">' + options.map(([v,s]) =>
      '<option value="' + v + '"' + (v === filters[key] ? ' selected' : '') + '>' + s + '</option>').join('') +
      '</select></label>';
  }
  const ratios = [...new Set(cards.filter(c => c.kind === filters.kind).flatMap(c =>
    c.versions.map(v => v.ratio)).filter(Boolean))].sort();
  const durations = [...new Set(cards.map(c => c.seconds).filter(Boolean))].sort((a,b) => a-b);
  $('filterPanel').innerHTML =
    select('ratio',t('화면비','Aspect ratio'),ratios.map(r => [r,r])) +
    (video ? select('seconds',t('요청한 길이','Prompt length'),durations.map(n => [n,n + t('초','s')])) : '') +
    select('reference',t('참조 자료','Reference'),[[true,t('참조 사용','With reference')],[false,t('그 외','Others')]]) +
    (video ? '<label class="check"><input name="timedOnly" type="checkbox" ' + (filters.timedOnly ? 'checked' : '') +
      '>' + t('시간 구간이 있는 영상만','Timed scripts only') + '</label>' : '') +
    '<button class="link">' + t('필터 초기화','Clear filters') + '</button>';
  $('filterPanel').querySelector('button').onclick = () => {
    for (const k of ['ratio','seconds','reference','timedOnly']) delete filters[k];
    drawFilters();
    search();
    $('filters').focus();
  };
}

function tile({card,version,direct,timed}, i) {
  const mediaVersion = previewVersion(card,version);
  const media = mediaVersion?.media;
  const video = card.kind === 'video';
  const title = h(card.title[lang()]);
  const copyLabel = texts[version.id]?.[lang()] ? t('전문 복사','Copy full prompt') : t('요약 복사','Copy short prompt');
  const cue = filters.query && timed && direct && bestCue(lib.cues(version.id,lang(),filters.query),media.seconds);
  const stamp = cue ? '<span class="match">' + icon('play',14) + clock(cue.start) + t('부터',' match') + '</span>' : '';
  const length = video && direct ? '<span class="time">' + icon('play',14) + clock(Math.round(media.seconds)) + '</span>' : '';
  const ratio = version.ratio || card.ratio;
  const layers = card.versions.length > 1 ? '<span class="layers">' + icon('stack',14) + card.versions.length + '</span>' : '';
  return '<article data-id="' + h(card.id) + '"><button class="open" title="' + title + '" data-open="' + i + '">' +
    '<span class="thumb">' + (direct ? '<img ' + (i > 7 ? 'loading="lazy"' : 'fetchpriority="high"') +
      ' src="' + h(poster(mediaVersion)) + '" alt="">' : '') +
    '<span class="fallback" ' + (direct ? 'hidden' : '') + '>' + icon('list',21) + h(card.brief[lang()]) + '</span>' +
    (direct ? '<span class="hover">' + icon(video ? 'play':'image',24) + '</span>' : '') +
    stamp + length + '</span><span class="tileTitle">' + title + '</span></button>' +
    '<div class="meta">' + t(...categories[card.category]) + (ratio ? '<i></i>' + h(ratio) : '') + layers +
    (!direct ? '<i></i>' + t('텍스트','Text') : '') + '</div>' +
    '<button class="icon quick" data-copy="' + i + '" aria-label="' + copyLabel + ' · ' + title +
    '" title="' + copyLabel + '">' + icon('copy',17) + '</button></article>';
}

function list() {
  grid.innerHTML = results.slice(0,limit).map(tile).join('') ||
    '<div class="empty">' + icon('search',32) + '<h2>' + t('일치하는 장면이 없습니다','No matching scenes') + '</h2><p>' +
    t('검색어를 줄이거나 필터를 해제해 보세요.','Try fewer words or remove a filter.') + '</p></div>';
  $('more').hidden = results.length <= limit;
  $('more').innerHTML = t('더 보기','Show more') + icon('down');
}

function search() {
  const count = ['ratio','seconds','reference','timedOnly'].filter(k => filters[k] != null).length;
  $('filters').innerHTML = icon('filter',17) + t('필터','Filters') + (count ? ' ' + count : '');
  filters.query = query.value.trim();
  filters.previewOnly = $('preview').checked;
  const active = !!(count || filters.category || filters.query || filters.previewOnly);
  results = lib.search(filters);
  $('found').className = active ? '' : 'sr';
  $('found').textContent = results.length + t('개 장면', results.length === 1 ? ' scene' : ' scenes');
  $('reset').hidden = !active;
  $('reset').innerHTML = icon('x',15) + t('초기화','Reset');
  limit = 24;
  list();
}

function reset() {
  query.value = '';
  $('preview').checked = false;
  for (const k of Object.keys(filters)) if (k !== 'kind') delete filters[k];
  drawNav();
  search();
  $('categories').scrollLeft = 0;
}

function notice() {
  const item = $('notice');
  item.innerHTML = closeButton() + '<h2 id="noticeTitle">' + t('출처와 이용 조건','Sources & licenses') + '</h2><p>' +
    t('두 저장소의 목록을 합친 뒤 중복 장면을 묶었습니다. 한국어 제목과 한영 요약을 새로 쓰고 분류와 시간 정보를 정리했습니다.',
      'We merged two collections, grouped repeated scenes, wrote Korean titles and short bilingual prompts, and revised categories and timings.') +
    '</p><h3>' + link(sources.api.site,'apimodels.app') + ' · CC BY 4.0</h3><p>' +
    t('편집 자료에 적용됩니다. 개별 프롬프트와 영상·이미지의 권리는 각 창작자에게 있습니다.',
      'Applies to editorial material. Creators retain rights to individual prompts, images and videos.') +
    '</p><h3>' + link(sources.awesome.site, 'Muse AI Generator') + ' · MIT</h3><p>' +
    t('저장소의 MIT 고지를 보존했습니다. 외부 게시물과 영상의 사용 조건은 원본에서 확인하세요.',
      'We retain the MIT notice. Check original posts and media for further permissions.') +
    '</p><p>' + t('전문에는 기계 번역이나 원본에 실린 영어판이 포함될 수 있습니다. 영상은 재생할 때 원본 사이트에 연결합니다. 표지가 없으면 원본에서 불러옵니다.',
      'Full texts may include machine translations or supplied English versions. Playback contacts the original host. Uncached covers load from that host.') +
    '</p><details><summary>' + t('라이선스 전문','Full licenses') + '</summary><pre>' + h(licenses) + '</pre></details>';
  modal(item);
}

function studio(input = '',kind = filters.kind, state) {
  if ($('detail').open) $('detail').close();
  if (editor.hidden) savedScroll = window.scrollY;
  $('library').hidden = $('searchBox').hidden = true;
  editor.hidden = false;
  drawNav();
  editorState = edit(input,kind,state);
  window.scrollTo(0,0);
}

function home() {
  if (editor.hidden) { reset(); window.scrollTo(0,0); return; }
  editor.hidden = true;
  $('library').hidden = $('searchBox').hidden = false;
  drawNav();
  window.scrollTo(0,savedScroll);
}

function panel(open) {
  $('filters').setAttribute('aria-expanded',String(open));
  $('filterPanel').hidden = !open;
}

$('searchBox').insertAdjacentHTML('afterbegin',icon('search',20));
$('about').innerHTML = icon('info',20);
$('about').onclick = notice;
$('previous').innerHTML = icon('left');
$('next').innerHTML = icon('right');
$('previous').onclick = () => $('categories').scrollBy({left:-300});
$('next').onclick = () => $('categories').scrollBy({left:300});
$('categories').onscroll = arrows;
window.addEventListener('resize',arrows);
$('brand').onclick = e => { e.preventDefault(); home(); };
$('studio').onclick = () => editor.hidden ?
  studio($('brief')?.value || '', $('medium')?.value || filters.kind, editorState?.()) : home();
$('language').onclick = () => {
  document.documentElement.lang = t('en','ko');
  if (!editor.hidden) editorState = edit($('brief').value,$('medium').value,editorState());
  drawNav();
  search();
};
$('kinds').onclick = e => {
  const kind = e.target.closest('button')?.dataset.kind;
  if (!kind || kind === filters.kind) return;
  filters.kind = kind;
  delete filters.category;
  delete filters.ratio;
  delete filters.timedOnly;
  delete filters.seconds;
  drawNav();
  search();
  $('categories').scrollLeft = 0;
  $('kinds').querySelector('[aria-pressed="true"]').focus();
};
$('categories').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  filters.category = button.dataset.topic;
  drawCategories();
  search();
  const selected = $('categories').querySelector('[aria-pressed="true"]');
  selected.focus({preventScroll:true});
  selected.scrollIntoView({block:'nearest',inline:'nearest'});
};
$('filters').onclick = () => panel($('filterPanel').hidden);
$('filterPanel').onchange = e => {
  const {name,value,type,checked} = e.target;
  if (!value || type === 'checkbox' && !checked) delete filters[name];
  else filters[name] = type === 'checkbox' ? checked : name === 'seconds' ? Number(value) :
    name === 'reference' ? value === 'true' : value;
  search();
};
$('preview').onchange = search;
$('reset').onclick = () => { reset(); query.focus(); };
$('more').onclick = () => {
  const first = limit;
  limit += 24;
  list();
  grid.querySelector('[data-open="' + first + '"]')?.focus({preventScroll:true});
};
query.oninput = search;
grid.addEventListener('error', e => {
  if (e.target.tagName === 'IMG') {
    e.target.nextElementSibling.hidden = false;
    e.target.remove();
  }
},true);
grid.onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  const {open,copy:id} = button.dataset;
  if (open != null) {
    showScene({lib, ...results[open], poster, studio, query:filters.query});
  } else {
    const {card,version} = results[id];
    const full = texts[version.id]?.[lang()];
    copy(full || card.brief[lang()],!full);
  }
};
document.addEventListener('click',e => {
  if (!e.target.closest('.filters')) panel(false);
});
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || !editor.hidden || e.isComposing) return;
  if (e.key === 'Escape' && !$('filterPanel').hidden) {
    panel(false);
    $('filters').focus();
  } else if (e.key === '/' && e.target !== query && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    query.focus();
  }
});
drawNav();
search();
