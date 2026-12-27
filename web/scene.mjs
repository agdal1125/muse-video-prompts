import {categories, previewVersion, bestCue} from '../lib/search.mjs';
import sources from '../data/sources.json' with {type:'json'};
import {$, lang, t, h, icon, link, modal, closeButton, copy} from './ui.mjs';

const unit = n => Number(n.toFixed(3)) + t('초','s');

export function showScene({lib,card,version,poster,studio,query}) {
  const dialog = $('detail');
  const video = card.kind === 'video';
  const versions = card.versions;
  const current = lib.texts[version.id] || {};
  const withMedia = previewVersion(card, version);
  const media = withMedia?.media;
  const source = sources[version.repo];
  const fields = [
    [lang(), t('한국어','English')], [t('en','ko'), t('English','한국어')],
    ['original',t('원문','Source')], ['sourceEn',t('출처 영문','Source EN')], ['brief',t('요약','Brief')],
  ].filter(([k]) => k === 'brief' || !!current[k]);
  const options = versions.map((v,i) => '<option value="' + i + '"' + (v === version ? ' selected' : '') +
    '>' + h((v.author || sources[v.repo].name) + ' · ' + v.id) + '</option>').join('');
  const origin = versions.length > 1 ?
    '<label class="versions">' + icon('stack',16) + t('버전','Version') +
      '<select id="version">' + options + '</select></label>' : '';
  const tabs = fields.map(([k,s]) => '<button data-text="' + k + '">' + s + '</button>').join('');
  const src = media && !media.related ? h(poster(withMedia)) : '';
  const label = t('영상 재생','Play video');
  const title = h(card.title[lang()]);
  const panel = !src ? '<div class="missing">' + icon('list',30) + '<p>' +
    (media?.related ? t('원본 게시물에 여러 장면이 있어 이 프롬프트의 영상을 특정하기 어렵습니다.',
      'The linked media may belong to a different scene in the same post.') :
      t('연결된 미리보기가 없습니다.','No preview is linked.')) + '</p></div>' :
    (video ? '<video playsinline preload="none" poster="' + src + '" aria-label="' + title + '"></video>' +
      '<button class="watch" aria-label="' + label + '">' + icon('play',30) + '</button>' :
      '<img src="' + src + '" alt="' + title + '">');
  const aspect = version.ratioSource === 'preview' ? version.ratio + t(' 영상 기준',' from preview') :
    version.listedRatio ? version.ratio + t(' 요청 · 목록 ',' requested · listed as ') + version.listedRatio : version.ratio;
  const requested = [t(...categories[card.category]), aspect, version.seconds && unit(version.seconds) +
    t(' 요청',' requested'), version.reference && t('참조 사용','Uses reference')].filter(Boolean).join(' · ');
  const related = t('관련 자료 확인','Related media');
  const result = video ? t('영상 새 창에서 열기','Open video') : t('원본 이미지 열기','Open full image');
  const credits = [version.post && link(version.post, version.author || 'X'),
    version.gallery && link(version.gallery,t('갤러리','Gallery')), link(version.source,source.name),
    withMedia && withMedia !== version && link(withMedia.gallery || withMedia.source,
      t('미리보기 출처 · ','Preview via ') + (withMedia.author || sources[withMedia.repo].name)),
    ...(version.reposts || []).map(p => link(p,'@' + new URL(p).pathname.split('/')[1])),
    ...(version.refs || []).map((p,i) => link(p,t('참조 ','Reference ') + (i+1)))].filter(Boolean);
  document.body.append($('toast'));
  dialog.innerHTML = closeButton() +
    '<div class="player"><div class="stage">' + panel + '</div>' +
    '<div class="mediaInfo">' + (media ? (media.width ? h(media.width + ' × ' + media.height + '  ·  ' + unit(media.seconds)) : '') +
      link(media.url, media.related ? related : result) : '') + '</div><div id="timeline"></div></div>' +
    '<div class="script"><h2 id="sceneTitle">' + title + '</h2><div class="spec">' + h(requested) + '</div>' +
      origin + '<div class="credit">' + credits.join('') + '</div>' +
    '<div id="textTabs">' + tabs + '</div><div class="textBody" tabindex="0">' +
      '<small id="provenance"></small><div id="wording"></div></div>' +
    '<div class="actions"><button class="outline" id="copyPrompt">' + icon('copy',17) + t('복사','Copy') +
      '</button><button class="primary" id="adapt">' + icon('pen',17) + t('다듬기','Refine') + '</button></div></div>';
  modal(dialog);
  const player = dialog.querySelector('video');
  const watch = dialog.querySelector('.watch');
  let within = '', selected;
  function highlight(key,cue) {
    if (key === 'brief' || !cue?.span) return;
    const [from,to] = cue.span;
    const text = current[key], view = $('wording'), mark = document.createElement('mark');
    mark.textContent = text.slice(from,to);
    view.replaceChildren(text.slice(0,from),mark,text.slice(to));
    const panel = view.parentElement;
    panel.scrollTop += mark.getBoundingClientRect().top - panel.getBoundingClientRect().top - 10;
  }
  function play(at) {
    if (!player?.isConnected) return;
    if (!player.src) player.src = media.url;
    player.controls = true;
    player.currentTime = at;
    watch.hidden = true;
    player.play().catch(() => { if (!player.error && !player.currentSrc) watch.hidden = false; });
  }
  if (player) {
    watch.onclick = () => play(0);
    player.onerror = () => {
      if (!player.isConnected) return;
      dialog.querySelector('.stage').innerHTML = '<p class="error" role="alert">' +
        t('영상을 불러오지 못했습니다. 원본 링크나 다른 버전을 확인해 주세요.',
          'Could not load the video. Open the source link or try another version.') + '</p>';
      for (const button of dialog.querySelectorAll('.cue')) {
        button.querySelector('svg')?.remove();
        button.disabled = !button.hasAttribute('data-script');
      }
    };
  }
  if ($('version')) $('version').onchange = e =>
    showScene({lib, card, version:versions[e.target.value], poster, studio, query});

  function drawTimeline(key) {
    const panel = $('timeline');
    const locale = key === 'brief' ? lang() : key;
    let cues = lib.cues(version.id,locale,within || query);
    if (!cues.length) { panel.hidden = true; return; }
    panel.hidden = false;
    panel.innerHTML = '<div class="cueHead"><b>' + t('대본 구간','Script cues') + '</b>' +
      '<input id="within" type="search" maxlength="256" placeholder="' + t('구간 검색','Find a cue') + '" aria-label="' +
      t('구간 검색','Find a cue') + '"></div><div class="segments"></div><div class="cues"></div>';
    const list = panel.querySelector('.cues');
    const strip = panel.querySelector('.segments');
    function jump(cue) {
      selected = cue;
      highlight(key,cue);
      if (player?.isConnected && (cue?.start ?? 0) < media.seconds) play(cue?.start ?? 0);
      else $('wording').querySelector('mark')?.scrollIntoView({block:'nearest'});
    }
    $('within').value = within;
    function render() {
      const showing = cues.filter(c => !within.trim() || c.hits);
      const match = bestCue(cues, media?.seconds);
      if (watch && !watch.hidden) {
        const from = match?.start ? t(unit(match.start) + '부터 재생','Play from ' + unit(match.start)) : '';
        watch.setAttribute('aria-label', from || label);
        watch.classList.toggle('from', !!from);
        watch.innerHTML = icon('play', from ? 20 : 30) + from;
        watch.onclick = () => jump(match);
      }
      const duration = Math.max(media?.seconds || 0, ...cues.map(c => c.end));
      strip.innerHTML = cues.map(({start,end,hits}) => '<i class="' + (hits ? 'hit' : '') +
        '" style="left:' + (100*start/duration) + '%;--span:' + (100*(end-start)/duration) + '%"></i>').join('');
      list.innerHTML = showing.map(({start,end,label,text,hits,span}) => {
        const seek = player?.isConnected && start < media.seconds;
        const read = span && key !== 'brief';
        const title = locale === 'original' ? text : label;
        return '<button class="cue' + (hits ? ' hit':'') + '" data-at="' + start + '" data-end="' + end +
          '" title="' + h(text.slice(0,260)) + '" ' + (read ? 'data-script' : seek ? '' : 'disabled') + '><span>' +
          (seek ? icon('play',14) : '') + unit(start) + '</span><span>' +
          h(title) + '</span></button>';
      }).join('') || '<p>' + t('일치하는 구간이 없습니다','No matching cues') + '</p>';
      const first = match ? list.querySelector('.hit[data-at="' + match.start + '"]') : list.querySelector('.hit');
      if (first) list.scrollTop = first.offsetTop - list.offsetTop;
    }
    $('within').oninput = e => {
      within = e.target.value;
      cues = lib.cues(version.id,locale,within || query);
      render();
    };
    list.onclick = e => {
      const button = e.target.closest('button');
      if (button && !button.disabled) jump(cues.find(c =>
        c.start === Number(button.dataset.at) && c.end === Number(button.dataset.end)));
    };
    if (player) player.ontimeupdate = () => {
      for (const b of list.children) b.classList.toggle('now',
        player.currentTime >= Number(b.dataset.at) && player.currentTime < Number(b.dataset.end));
    };
    render();
    if (selected) highlight(key,cues.find(c => c.start === selected.start && c.end === selected.end));
  }

  function choose(key) {
    for (const button of $('textTabs').children) button.setAttribute('aria-pressed',String(button.dataset.text === key));
    const body = key === 'brief' ? card.brief[lang()] : current[key];
    $('wording').textContent = body;
    $('wording').parentNode.scrollTop = 0;
    const supplied = key === 'original' || key === 'sourceEn' || key === 'en' &&
      (current.original === current.en || !current.sourceEn && (version.repo === 'awesome' || version.id === 'MV021'));
    const note = key === 'brief' ? t('장면을 바탕으로 작성한 요약','Short adaptation') :
      supplied ? t('출처 수록본','Source text') : t('로컬 번역본 · 수치와 대사는 원문과 대조하세요','Local translation · Check numbers and dialogue against the source');
    const extra = card.id === 'MV205' ? t(' · 중복된 대나무 숲 장면은 MV137에 있습니다.',' · See MV137 for the bamboo sequence.') :
      version.id === 'MV092' ? t(' · 뒤에 붙은 별도 대화는 제외했습니다.',' · Unrelated chat omitted.') : '';
    $('provenance').textContent = note + extra + (version.note ? ' · ' + version.note[lang()] : '');
    $('copyPrompt').onclick = () => copy(body,key === 'brief');
    $('adapt').onclick = () => studio(body,card.kind);
    drawTimeline(key);
  }
  $('textTabs').onclick = e => { if (e.target.dataset.text) choose(e.target.dataset.text); };
  choose(fields[0][0]);
}
