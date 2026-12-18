'use strict';
(() => {
  // Small grid-aligned icons stay legible even when the window is scaled down.
  const glyph = {
    map:'M0 4l8-3 8 3 8-3v19l-8 3-8-3-8 3zm3 2v13l4-1V5zm7-1v13l4 1V6zm7 1v13l4-1V5z',
    tide:'M1 9h3V7h3V4h4V2h7v2h3v3h-3V6h-4v2h-2v4h2v2h4v-2h3v-2h2v6h-3v2h-7v-2H9v-2H6v2H3v2H1zm0 11h4v-2h5v2h8v-1h5v3h-6v1h-6v-2H6v2H1z',
    fire:'M11 0h3v3h3v4h2v4h2V8h2v10h-2v3h-3v2H6v-2H3v-4H1V9h2V6h2v5h3V8h2V5h1zM9 20h6v-2h2v-4h-3v-3h-2v3h-2v3H8v2h1z',
    snow:'M11 0h2v4l3-3 2 2-5 5v2l3-1 2-5h3l-2 4 5-1v3l-5 1 4 3-2 2-5-4h-2l2 3 5 2-1 3-4-2 2 4-3 1-3-6-3 6-3-1 2-4-4 2-1-3 5-2 2-3H8l-5 4-2-2 4-3-5-1V7l5 1-2-4h3l2 5 3 1V8L6 3l2-2 3 3zm0 11v2h2v-2z',
    keys:'M0 4h24v16H0zm2 2v12h20V6zm1 1h3v2H3zm5 0h3v2H8zm5 0h3v2h-3zm5 0h3v2h-3zM3 11h3v2H3zm5 0h3v2H8zm5 0h3v2h-3zm5 0h3v2h-3zM6 15h12v2H6z',
    rift:'M9 0h6v2h4v2h2v2h2v5h-3V8h-2V6h-3V4H9v2H7v2H5v6h2v2h2v2h6v-2h2v-2h2v-2h3v5h-2v2h-2v2h-4v2H8v-2H5v-2H3v-2H1v-4H0V9h2V6h2V4h2V2h3zM11 6h2v3h2v2h2v2h-2v1h-2v2h-2v-2H9v-2H7v-2h2V9h2z',
    hammer:'M11 1h6v2h2v2h2v2h2v6h-2v2h-4v-2h-2v-2h-2v3h-2v2H9v2H7v2H5v2H2v-1H1v-3h2v-2h2v-2h2v-2h2V9H7V7H5V5h2V3h4z',
    download:'M10 1h4v9h5v3h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-3h5zM2 16h3v4h14v-4h3v7H2z',
    open:'M1 4h9v2h12v4H6l-3 9V9H1zm6 8h17l-3 9H4zM1 7h2v13H1z',
    exit:'M2 2h12v4H6v12h8v4H2zM15 5h3v3h3v2h3v4h-3v2h-3v3h-3v-5H9v-4h6z',
    party:'M6 3h6v2h2v6h-2v2H6v-2H4V5h2zm10 2h4v2h2v4h-2v2h-4zm-12 10h9v1h2v2h2v4H1v-4h1v-2h2zm12 0h5v2h2v5h-4v-5h-3z',
    left:'M14 2h4v4h-4v4h-4v4h4v4h4v4h-4v-2h-3v-3H8v-3H5v-4h3V7h3V4h3z',
    right:'M6 2h4v2h3v3h3v3h3v4h-3v3h-3v3h-3v2H6v-4h4v-4h4v-4h-4V6H6z',
    play:'M6 2h3v2h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H9v2H6z',
    sound:'M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1zm13-2h2v2h2v6h-2v2h-2v-3h1v-4h-1zm4-4h2v2h2v3h1v8h-1v3h-2v2h-2v-3h2v-3h1V9h-1V6h-2z',
    mute:'M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1zm13-1h3v2h3V8h3v3h-2v2h2v3h-3v-2h-3v2h-3v-3h2v-2h-2z',
    book:'M1 4h2V2h6v1h2v1h2V3h2V2h6v2h2v16h-8v1h-2v1h-2v-1H9v-1H1zm3 1v12h5v1h2V6H9V5zm16 0h-5v1h-2v12h2v-1h5zM5 8h4v2H5zm0 4h4v2H5zm10-4h4v2h-4zm0 4h4v2h-4z',
    fullscreen:'M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zM2 14h3v5h5v3H2zm17 0h3v8h-8v-3h5z',
    minimize:'M7 2h3v8H2V7h5zm7 0h3v5h5v3h-8zM2 14h8v8H7v-5H2zm12 0h8v3h-5v5h-3z',
    settings:'M9 1h6v3h2V3h3v2h1v3h-1v1h3v6h-3v1h1v3h-1v2h-3v-1h-2v3H9v-3H7v1H4v-2H3v-3h1v-1H1V9h3V8H3V5h1V3h3v1h2zm1 6v1H8v2H7v4h1v2h2v1h4v-1h2v-2h1v-4h-1V8h-2V7z',
    tree:'M10 1h4v2h2v4h-2v2h-1v2h6V9h2v3h1v3h-2v2h-3v-2h-1v-2h-3v3h1v1h2v4h-2v2h-4v-2H8v-4h2v-1h1v-3H8v2H7v2H4v-2H2v-3h1V9h2v2h6V9h-1V7H8V3h2zm1 3v2h2V4z',
    swords:'M1 1h5v2h2v2h2v2h2v2h2v2h2v2h2v-2h2v3h-1v2h1v1h2v2h1v3h-4v-2h-2v-2h-2v2h-3v-2h2v-2H12v-2h-2v-2H8v-2H6V8H4V6H2V5H1zm22 0v5h-2v2h-2v2h-2v1h-1V9h-2V7h1V5h2V3h2V1zM3 11h2v2h2v-1h1v2h2v1H9v2h2v3H8v-2H7v1H6v2H4v2H1v-4h2v-2h2v-2H3z',
    bow:'M17 2h5v5h-2v2h-2V6L7 17h3v2H7v2H5v2H1v-4h2v-2h2v-3h2v2l10-11h-2V3h2zM2 3h6v2H5v2H3v3H1V5h1zm6 2h4v2H8zm4 2h2v2h-2zm3 4h2v2h-2zm2 2h2v3h-2zm2 3h2v4h-2v2h-6v-2h4v-2h2z',
    staff:'M15 1h3v3h3v3h3v3h-4v2h-4v-2h-3V7h-2V4h4zM9 8h2v3h2v2h3v2h-5v2H9v2H7v2H5v2H1v-4h2v-2h2v-2h2v-2h2zM4 2h2v2h2v2H6v2H4V6H2V4h2zm14 14h2v2h2v2h-2v2h-2v-2h-2v-2h2z',
    shield:'M10 1h4v2h4v1h4v10h-2v3h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-3H2V4h4V3h4zm2 4v14h2v-2h2v-2h2v-3h1V7h-4V6h-2V5z',
    dagger:'M19 1h4v5h-2v4h-2v2h-2v2h-3v2h2v3h-3v-2h-3v2H8v2H6v2H2v-4h2v-2h2v-2h2v-3H6V9h3v2h2V9h2V7h2V5h2V3h2z',
    heart:'M3 3h6v2h2v2h2V5h2V3h6v2h2v8h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3v-2H1V5h2zm1 4v4h2V9h2V7z',
    boot:'M10 1h11v5h-1v6h-1v5h2v5H3v-1H1v-4h2v-2h4v-2h2V9H5V7h4V6H2V4h8zm3 6v6h2V7z',
    spark:'M11 0h2v5h2v3h2v2h3v1h4v2h-4v1h-3v2h-2v3h-2v5h-2v-5H9v-3H7v-2H4v-1H0v-2h4v-1h3V8h2V5h2z',
    hourglass:'M4 1h16v3h-2v5h-2v2h-2v2h2v2h2v5h2v3H4v-3h2v-5h2v-2h2v-2H8V9H6V4H4zm4 3v3h8V4zm3 11v2H9v2h6v-2h-2v-2z',
    coin:'M8 1h8v2h4v3h2v12h-2v3h-4v2H8v-2H4v-3H2V6h2V3h4zm3 5v12h2V6z',
    lock:'M7 1h10v2h2v7h2v12H3V10h2V3h2zm2 3v2H8v4h8V6h-1V4zm2 9v5h2v-5z',
    check:'M2 11h3v2h2v2h3v-3h2v-2h2V8h2V6h2V4h4v5h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2H7v-2H5v-2H3v-2H1v-4z',
    close:'M3 3h4v2h2v2h2v2h2V7h2V5h2V3h4v4h-2v2h-2v2h-2v2h2v2h2v2h2v4h-4v-2h-2v-2h-2v-2h-2v2H9v2H7v2H3v-4h2v-2h2v-2h2v-2H7V9H5V7H3z',
    pause:'M5 3h5v18H5zm9 0h5v18h-5z',
    plus:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
    flag:'M3 2h3v1h3V2h7v1h6v12h-6v-1H9v1H6v8H3z',
    crown:'M1 5h2v2h2v2h3V7h2V4h1V2h2v2h1v3h2v2h3V7h2V5h2v9h-2v3H3v-3H1zm2 14h18v3H3z',
    bag:'M9 1h6v2h2v3h2v2h2v9h2v4h-2v2H3v-2H1v-4h2V8h2V6h2V3h2zm1 2v3h4V3zM7 13v2h4v2h2v-2h4v-2z',
    reroll:'M7 2h9v2h3V1h3v9h-9V7h4V6h-2V5H8v2H6v3H3V6h2V4h2zm11 12h3v4h-2v2h-2v2H8v-2H5v3H2v-9h9v3H7v1h2v1h7v-2h2z',
    skull:'M6 2h12v2h3v3h2v9h-5v6h-3v-3h-2v3h-2v-3H9v3H6v-6H1V7h2V4h3zm-1 7v5h5v-4H8V9zm11 0v1h-2v4h5V9z'
  };
  const gem='<path fill="#451f76" d="M10 0h4v2h3v2h3v3h2v9h-2v2h-3v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-3H2V8h2V6h2V4h2V2h2z"/><path fill="#9c53ed" d="M10 2h4v2h3v2h2v2h1v7h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4V9h2V7h2V5h2z"/><path fill="#e4a5ff" d="M10 2h4v2h2v2h-3v2h-2v4H4V9h2V7h2V5h2z"/><path fill="#7035d9" d="M12 12h8v3h-2v2h-2v2h-2v2h-3z"/><path fill="#ffcfff" d="M11 11h7v2h-5v6h-2z"/><path fill="#fff" d="M9 6h3v3H9z"/>';
  const crest='<path fill="#ab4923" d="M0 8h16V6h3V3h3V0h4v3h3v3h3v2h16v6h-3v5h-4v4h-4v3h-5v3h-4v4h-2v4h-4v-4h-2v-4h-4v-3h-5v-3H7v-4H3v-5H0Z"/><path fill="#ffb731" d="M0 7h14v2h4V6h3V3h2V0h2v3h2v3h3v3h4V7h14v5h-4v4h-4v4h-5v3h-4v2h-4v4h-2v5h-2v-5h-2v-4h-4v-2h-4v-3H8v-4H4v-4H0z"/><path fill="#fff4a1" d="M1 7h13v2H1zm33 0h13v2H34zm-11-6h2v3h2v3h3v3h-3V8h-6v2h-3V7h3V4h2z"/><path fill="#9d3a18" d="M5 12h9v2H5zm4 5h7v2H9zm25-5h9v2h-9zm-2 5h7v2h-7z"/><path fill="#55203c" d="M21 7h6v3h3v3h3v4h-3v3h-3v4h-2v3h-2v-3h-2v-4h-3v-3h-3v-4h3v-3h3z"/><path fill="#f45421" d="M23 5h2v4h2v3h2v2h2v2h-2v2h-2v3h-2v3h-2v-3h-2v-3h-2v-2h-2v-2h2v-2h2V9h2z"/><path fill="#ffca45" d="M23 7h2v5h2v2h2v2h-2v1h-2v3h-2v-3h-2v-1h-2v-2h2v-2h2z"/><path fill="#fffbd6" d="M23 10h2v4h2v2h-2v2h-2v-2h-2v-2h2z"/>';
  DB.glyphPath=name=>glyph[name]||glyph.spark;
  DB.icon = (name, cls='') => '<svg aria-hidden="true" class="icon '+cls+'" viewBox="0 0 '+(name==='crest'?'48 38':'24 24')+'" fill="currentColor" shape-rendering="crispEdges">'+(name==='crest'?crest:name==='gem'?gem:'<path fill-rule="evenodd" d="'+(glyph[name]||glyph.spark)+'"/>')+'</svg>';
})();
