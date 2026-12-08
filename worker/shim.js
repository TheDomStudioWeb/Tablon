// data.js de la app es un script de navegador que escribe en window.TABLON_DATA.
// En el Worker no hay window: lo apuntamos al global antes de importarlo.
globalThis.window = globalThis;
