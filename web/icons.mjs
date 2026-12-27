const paths = {
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-11-5L7 9m10-5-3 5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.3"/><path d="m4 18 4-4 3 3 6-7 4 5"/>',
  play: '<path d="M6 4.8c0-1 .9-1.3 1.7-.8l12 7.1q1.5.9 0 1.8l-12 7.1c-.8.5-1.7.2-1.7-.8Z" fill="currentColor" stroke="none"/>',
  pen: '<path d="m14 6 4 4M4 20l4.4-1L21 6.5 17.5 3 5 15.5 4 20Z"/><path d="M12 20h9"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 12h18"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.3"/>',
  filter: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="M4 12.5 9.5 18 20 6"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16H3.5A.5.5 0 0 1 3 15.5V5a2 2 0 0 1 2-2h10.5a.5.5 0 0 1 .5.5V4"/>',
  stack:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
  external:'<path d="m9 15 11-11M12 4h8v8M5 5H4v15h15v-1"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  list:'<path d="M4 5h16M4 10h16M4 15h10M4 20h6"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
};

export function icon(name,size = 19) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] + '</svg>';
}
