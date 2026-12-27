import {interview, refine} from '../plugin/lib/interview.mjs';
import {label} from '../plugin/lib/dsl.mjs';
import {templates} from '../plugin/lib/templates.mjs';
import {$, lang, t, h, icon, copy} from './ui.mjs';

export function edit(input, kind, state) {
  $('editor').innerHTML =
    '<h1>' + t('프롬프트 다듬기','Refine a prompt') + '</h1>' +
    '<p>' + t('원하는 내용만 더하세요. 여기서는 생성 요청을 보내지 않습니다.',
      'Choose what to add. This workspace only prepares a draft.') + '</p>' +
    '<div class="workspace"><div><div class="editorHead"><label for="brief">' + t('내 프롬프트','Your prompt') + '</label>' +
    '<select id="medium" aria-label="' + t('종류','Medium') + '"><option value="video">' + t('영상','Video') +
    '</option><option value="image">' + t('이미지','Image') + '</option></select></div>' +
    '<textarea id="brief" maxlength="100000" placeholder="' +
      t('예) 비 내리는 서울 골목을 걷는 검은 고양이','Try a black cat walking in a rainy alley in Seoul') + '"></textarea>' +
    '<div class="actions"><button id="example" class="link">Muse DSL ' + t('예시','example') + '</button>' +
    '<button class="primary" id="inspect">' + t('빠진 내용 확인','Review details') + icon('arrow',17) + '</button></div>' +
    '<details id="template" hidden><summary>' + t('예시 보기','View example') + '</summary><pre></pre>' +
    '<button id="use" class="outline"></button></details>' +
    '<div id="issues" role="alert"></div></div><div id="interview"></div></div><section id="draft" hidden></section>';
  const box = $('brief'), questions = $('interview'), draft = $('draft');
  $('medium').value = kind;
  box.value = input;
  let args, choices, mode, result;
  function changed() {
    questions.innerHTML = '<p class="hint">' +
      t('프롬프트를 확인하면 연출에 영향을 주는 질문을 최대 세 개까지 보여 드립니다.',
        'Review your brief to see up to three choices that could change the result.') + '</p>';
    $('issues').textContent = '';
    draft.hidden = true;
    $('template').hidden = true;
  }

  function update() {
    try {
      result = refine({...args, mode, choices});
      $('issues').textContent = '';
    } catch (e) {
      draft.hidden = true;
      $('issues').textContent = e.message;
      return;
    }
    draft.hidden = false;
    draft.innerHTML = '<div class="editorHead"><h2>' + t('완성된 초안','Draft') + '</h2><div class="actions">' +
      '<button id="copyDSL" class="outline">' + icon('copy',16) + 'DSL</button>' +
      '<button id="copyDraft" class="primary">' + icon('copy',16) + t('프롬프트 복사','Copy prompt') +
      '</button></div></div><pre tabindex="0">' + h(result.prompt) + '</pre>' +
      '<details><summary>' + t('결정과 다른 선택지','Decisions and alternatives') + ' (' + result.decisions.length + ')</summary>' +
      (result.decisions.map(d => '<p><strong>' + h(d.label + ' · ' + d.value) + '</strong> ' +
        (d.by === 'delegated' ? t('추천 적용','Suggested') : t('직접 선택','Selected')) + '<br>' +
        t('다른 선택지','Alternatives') + ' · ' + h(d.alternatives.join(' / ')) + '</p>').join('') ||
        '<p>' + t('추가한 내용이 없습니다.','No details added.') + '</p>') +
      '</details><details><summary>Muse DSL</summary><pre>' + h(result.dsl) + '</pre></details>';
    $('copyDraft').onclick = () => copy(result.prompt);
    $('copyDSL').onclick = () => copy(result.dsl);
    for (const b of questions.querySelectorAll('[data-answer]')) {
      const selected = choices[b.dataset.field] ?? (mode === 'recommend' ? 1 : 0);
      b.setAttribute('aria-pressed',String(selected === Number(b.dataset.answer)));
    }
  }

  function review(saved) {
    args = {input:box.value, kind:$('medium').value, lang:lang()};
    choices = saved?.choices || {};
    mode = saved?.mode || 'custom';
    let report;
    try {
      report = interview(args);
    } catch (e) {
      $('issues').textContent = e.message;
      return;
    }
    const {questions:items,covered} = report;
    questions.innerHTML = '<h2>' + t('생성 전 확인','Before generation') + '</h2>' +
      (covered.length ? '<p>' + t('이미 지정한 내용','Detected') + ' · ' +
        covered.map(k => label(k,lang())).join(', ') + '</p>' : '') +
      (items.map(({field,question,options}) => '<fieldset><legend>' + h(question) + '</legend>' +
        '<div class="answers">' + options.map((option,i) =>
          '<button data-field="' + field + '" data-answer="' + (i+1) + '">' + h(option) + '</button>').join('') +
          '</div><input data-custom="' + field + '" type="text" maxlength="1000" aria-label="' +
          h(question) + '" placeholder="' + t('직접 입력하거나 비워 두세요','Type your own answer or leave blank') +
          '"></fieldset>').join('') || '<p>' + t('핵심 연출을 이미 지정했습니다.','The key details are covered.') + '</p>') +
      '<div class="actions">' + (items.length ? '<button id="skip" class="link">' + t('원문 유지','Keep as is') + '</button>' +
        '<button id="recommend" class="outline">' + t('추천 적용','Use suggestions') + '</button>' : '') +
        '<button class="primary" id="jump">' + t('초안 보기','View draft') + icon('down',16) + '</button></div>';
    const select = (field,value) => {
      if (mode === 'as_is') mode = 'custom';
      choices[field] = value;
      update();
    };
    for (const button of questions.querySelectorAll('[data-answer]')) {
      button.onclick = () => {
        const {field,answer} = button.dataset;
        questions.querySelector('[data-custom="' + field + '"]').value = '';
        select(field, button.getAttribute('aria-pressed') === 'true' ? 0 : Number(answer));
      };
    }
    for (const entry of questions.querySelectorAll('[data-custom]')) {
      const field = entry.dataset.custom;
      if (typeof choices[field] === 'string') entry.value = choices[field];
      entry.oninput = () => select(field, entry.value.trim());
    }
    for (const id of ['skip','recommend']) if ($(id)) $(id).onclick = () => {
      choices = {};
      mode = id === 'skip' ? 'as_is' : 'recommend';
      for (const field of questions.querySelectorAll('input')) field.value = '';
      update();
    };
    $('jump').onclick = () => (draft.hidden ? $('issues') : draft).scrollIntoView({block:'start'});
    update();
  }

  box.oninput = changed;
  $('medium').onchange = changed;
  $('example').onclick = () => {
    const sample = templates[lang()][$('medium').value];
    $('template').hidden = false;
    $('template').open = true;
    $('template').querySelector('pre').textContent = sample;
    $('use').textContent = box.value ? t('예시로 교체','Replace with example') : t('예시 사용','Use example');
    $('use').onclick = () => { box.value = sample; changed(); review(); };
  };
  $('inspect').onclick = () => {
    review();
    if (window.innerWidth < 860) ($('issues').textContent ? $('issues') : questions).scrollIntoView({block:'start'});
  };
  changed();
  if (input.trim()) review(state);
  else box.focus();
  return () => draft.hidden ? undefined : {choices,mode};
}
