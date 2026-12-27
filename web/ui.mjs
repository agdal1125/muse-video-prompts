import {icon} from './icons.mjs';
export {icon};
export const $ = id => document.getElementById(id);
export const lang = () => document.documentElement.lang;
export const t = (ko,en) => lang() === 'ko' ? ko : en;
export const h = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;');

export function link(href, text) {
  return '<a href="' + h(href) + '" target="_blank" rel="noopener noreferrer">' +
    h(text) + icon('external',13) + '</a>';
}

let timer;
export async function copy(text, brief = false) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.className = 'sr';
    (document.querySelector('dialog[open]') || document.body).append(field);
    field.select();
    const done = document.execCommand('copy');
    field.remove();
    if (!done) { window.prompt(t('직접 복사해 주세요','Copy this text'),text); return; }
  }
  const toast = $('toast');
  (document.querySelector('dialog[open]') || document.body).append(toast);
  toast.textContent = brief ? t('요약 프롬프트를 복사했습니다','Short prompt copied') :
    t('클립보드에 복사했습니다','Copied to clipboard');
  toast.classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('visible'),1800);
}

export function modal(dialog) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      dialog.close();
  };
  dialog.onclose = () => {
    if (dialog.open) return;
    document.body.append($('toast'));
    dialog.replaceChildren();
  };
  if (!dialog.open) dialog.showModal();
}
export const closeButton = () => '<button class="icon close" aria-label="' + t('닫기','Close') +
  '" autofocus>' + icon('x',22) + '</button>';
