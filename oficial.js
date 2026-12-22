/* Tablón · fixtures, cuadros y resultados OFICIALES de la temporada 2027 (cargados el 22/12/2026).
   Viajan con la app: se ven sin cargar nada desde el panel. Lo que el administrador guarde en la nube
   (fechas, sedes, sorteos nuevos, resultados) se suma encima y manda sobre esto.
   Lo usan la app (nube.js) y el worker (worker/worker.js).
   Fuentes: AFA (Liga Profesional y Primera Nacional, 22/12), sorteo de la Copa Argentina (22/12) y CONMEBOL (17 y 19/12). */
(function(){
const D = window.TABLON_DATA, TS = Date.UTC(2026, 11, 22, 22);
const dias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const pares = txt => txt.split(' ').map(x => x.split(':'));
/* d = domingo de la fecha (así la publica la AFA). desde = viernes: mientras un partido no tenga día y hora,
   el Prode y la Fantasía cierran ahí, para que nadie pronostique un partido ya jugado. */
const fecha = (n, d, ps, est) => Object.assign({ n, d, desde: dias(d, -2), ps }, est ? { est: true } : {});
const zonas = c => Object.fromEntries(Object.entries(D.comps[c].zonas).map(([z, ts]) => [z, ts.map(t => t.id)]));

/* ===== Liga Profesional: 30 fechas (1 a 15 Apertura, 16 a 30 Clausura). local:visitante; el último de cada fecha es el clásico o pareja ===== */
const LPF = [
  ['2027-01-24','argentinos:gimnasia-m racing:godoy-cruz river:gimnasia-lp union:belgrano lanus:san-lorenzo newells:barracas central-cordoba:defensa ind-rivadavia:platense madryn:independiente estudiantes:boca talleres:instituto huracan:banfield riestra:central sarmiento:atl-tucuman tigre:velez'],
  ['2027-01-31','defensa:newells barracas:lanus san-lorenzo:union belgrano:river gimnasia-lp:racing godoy-cruz:argentinos gimnasia-m:tigre central:sarmiento banfield:riestra instituto:huracan boca:talleres independiente:estudiantes platense:madryn velez:ind-rivadavia atl-tucuman:central-cordoba'],
  ['2027-02-07','tigre:godoy-cruz argentinos:gimnasia-lp racing:belgrano boca:san-lorenzo union:barracas lanus:defensa newells:central-cordoba madryn:velez estudiantes:platense talleres:independiente huracan:river riestra:instituto sarmiento:banfield central:atl-tucuman gimnasia-m:ind-rivadavia'],
  ['2027-02-14','central-cordoba:lanus defensa:union barracas:boca san-lorenzo:racing belgrano:argentinos gimnasia-lp:tigre godoy-cruz:gimnasia-m banfield:atl-tucuman instituto:sarmiento river:riestra independiente:huracan platense:talleres velez:estudiantes ind-rivadavia:madryn newells:central'],
  ['2027-02-21','gimnasia-m:gimnasia-lp tigre:belgrano argentinos:san-lorenzo racing:barracas river:defensa union:central-cordoba lanus:newells estudiantes:ind-rivadavia talleres:velez huracan:platense riestra:independiente sarmiento:boca atl-tucuman:instituto central:banfield godoy-cruz:madryn'],
  ['2027-02-28','newells:union central-cordoba:river defensa:racing barracas:argentinos san-lorenzo:tigre belgrano:gimnasia-m gimnasia-lp:godoy-cruz instituto:central boca:atl-tucuman independiente:sarmiento platense:riestra velez:huracan ind-rivadavia:talleres madryn:estudiantes lanus:banfield'],
  ['2027-03-07','godoy-cruz:belgrano gimnasia-m:san-lorenzo tigre:barracas argentinos:defensa racing:central-cordoba boca:newells union:lanus talleres:madryn huracan:ind-rivadavia riestra:velez sarmiento:platense atl-tucuman:independiente central:river banfield:instituto gimnasia-lp:estudiantes'],
  ['2027-03-14','lanus:boca newells:racing central-cordoba:argentinos defensa:tigre barracas:gimnasia-m san-lorenzo:godoy-cruz belgrano:gimnasia-lp river:banfield independiente:central platense:atl-tucuman velez:sarmiento ind-rivadavia:riestra madryn:huracan estudiantes:talleres union:instituto'],
  ['2027-03-21','gimnasia-lp:san-lorenzo godoy-cruz:barracas gimnasia-m:defensa tigre:central-cordoba argentinos:newells racing:lanus river:union huracan:estudiantes riestra:madryn sarmiento:ind-rivadavia atl-tucuman:velez central:platense banfield:independiente instituto:boca belgrano:talleres'],
  ['2027-04-04','union:racing lanus:argentinos newells:tigre central-cordoba:gimnasia-m defensa:godoy-cruz barracas:gimnasia-lp san-lorenzo:belgrano independiente:instituto platense:banfield velez:central ind-rivadavia:atl-tucuman madryn:sarmiento estudiantes:riestra talleres:huracan boca:river'],
  ['2027-04-11','belgrano:barracas gimnasia-lp:defensa godoy-cruz:central-cordoba gimnasia-m:newells tigre:lanus argentinos:union racing:river riestra:talleres sarmiento:estudiantes atl-tucuman:madryn central:ind-rivadavia banfield:velez instituto:platense boca:independiente san-lorenzo:huracan'],
  ['2027-04-18','river:argentinos union:tigre lanus:gimnasia-m newells:godoy-cruz central-cordoba:gimnasia-lp defensa:belgrano barracas:san-lorenzo platense:boca velez:instituto ind-rivadavia:banfield madryn:central estudiantes:atl-tucuman talleres:sarmiento huracan:riestra racing:independiente'],
  ['2027-04-25','san-lorenzo:defensa belgrano:central-cordoba gimnasia-lp:newells godoy-cruz:lanus gimnasia-m:union tigre:river argentinos:racing sarmiento:huracan atl-tucuman:talleres central:estudiantes banfield:madryn instituto:ind-rivadavia boca:velez independiente:platense barracas:riestra'],
  ['2027-05-02','racing:tigre river:gimnasia-m union:godoy-cruz lanus:gimnasia-lp newells:belgrano central-cordoba:san-lorenzo defensa:barracas velez:independiente ind-rivadavia:boca madryn:instituto estudiantes:banfield talleres:central huracan:atl-tucuman riestra:sarmiento argentinos:platense'],
  ['2027-05-09','barracas:central-cordoba san-lorenzo:newells talleres:lanus gimnasia-lp:union godoy-cruz:river gimnasia-m:racing tigre:argentinos atl-tucuman:riestra central:huracan banfield:belgrano instituto:estudiantes boca:madryn independiente:ind-rivadavia platense:velez sarmiento:defensa'],
  ['2027-07-04','ind-rivadavia:argentinos madryn:racing estudiantes:river talleres:union huracan:lanus riestra:newells sarmiento:central-cordoba platense:gimnasia-m independiente:godoy-cruz boca:gimnasia-lp instituto:belgrano banfield:san-lorenzo central:barracas atl-tucuman:defensa velez:tigre'],
  ['2027-07-11','newells:sarmiento lanus:riestra union:huracan river:talleres racing:estudiantes argentinos:madryn tigre:ind-rivadavia defensa:central barracas:banfield san-lorenzo:instituto belgrano:boca gimnasia-lp:independiente godoy-cruz:platense gimnasia-m:velez central-cordoba:atl-tucuman'],
  ['2027-07-18','madryn:tigre estudiantes:argentinos talleres:racing huracan:boca riestra:union sarmiento:lanus atl-tucuman:newells velez:godoy-cruz platense:gimnasia-lp independiente:belgrano river:san-lorenzo instituto:barracas banfield:defensa central-cordoba:central ind-rivadavia:gimnasia-m'],
  ['2027-07-25','lanus:atl-tucuman union:sarmiento boca:riestra racing:huracan argentinos:talleres tigre:estudiantes gimnasia-m:madryn central-cordoba:banfield defensa:instituto barracas:river san-lorenzo:independiente belgrano:platense gimnasia-lp:velez godoy-cruz:ind-rivadavia central:newells'],
  ['2027-08-01','estudiantes:gimnasia-m talleres:tigre huracan:argentinos riestra:racing sarmiento:river atl-tucuman:union lanus:central ind-rivadavia:gimnasia-lp velez:belgrano platense:san-lorenzo independiente:barracas boca:defensa instituto:central-cordoba newells:banfield madryn:godoy-cruz'],
  ['2027-08-15','union:central river:atl-tucuman racing:sarmiento argentinos:riestra tigre:huracan gimnasia-m:talleres godoy-cruz:estudiantes newells:instituto central-cordoba:boca defensa:independiente barracas:platense san-lorenzo:velez belgrano:ind-rivadavia gimnasia-lp:madryn banfield:lanus'],
  ['2027-08-22','talleres:godoy-cruz huracan:gimnasia-m riestra:tigre sarmiento:argentinos atl-tucuman:racing central:boca banfield:union madryn:belgrano ind-rivadavia:san-lorenzo velez:barracas platense:defensa independiente:central-cordoba river:newells instituto:lanus estudiantes:gimnasia-lp'],
  ['2027-08-29','boca:banfield racing:central argentinos:atl-tucuman tigre:sarmiento gimnasia-m:riestra godoy-cruz:huracan gimnasia-lp:talleres lanus:river newells:independiente central-cordoba:platense defensa:velez barracas:ind-rivadavia san-lorenzo:madryn belgrano:estudiantes instituto:union'],
  ['2027-09-05','huracan:gimnasia-lp riestra:godoy-cruz sarmiento:gimnasia-m atl-tucuman:tigre central:argentinos banfield:racing river:instituto estudiantes:san-lorenzo madryn:barracas ind-rivadavia:defensa velez:central-cordoba platense:newells independiente:lanus union:boca talleres:belgrano'],
  ['2027-09-12','racing:instituto argentinos:banfield tigre:central gimnasia-m:atl-tucuman godoy-cruz:sarmiento gimnasia-lp:riestra belgrano:huracan union:independiente lanus:platense newells:velez central-cordoba:ind-rivadavia defensa:madryn barracas:estudiantes san-lorenzo:talleres river:boca'],
  ['2027-09-19','riestra:belgrano sarmiento:gimnasia-lp atl-tucuman:godoy-cruz central:gimnasia-m banfield:tigre instituto:argentinos boca:racing talleres:barracas estudiantes:defensa madryn:central-cordoba ind-rivadavia:newells velez:lanus platense:union independiente:river huracan:san-lorenzo'],
  ['2027-10-10','argentinos:boca tigre:instituto gimnasia-m:banfield godoy-cruz:central gimnasia-lp:atl-tucuman belgrano:sarmiento san-lorenzo:riestra river:platense union:velez lanus:ind-rivadavia newells:madryn central-cordoba:estudiantes defensa:talleres barracas:huracan independiente:racing'],
  ['2027-10-17','sarmiento:san-lorenzo atl-tucuman:belgrano central:gimnasia-lp banfield:godoy-cruz instituto:gimnasia-m boca:tigre argentinos:independiente huracan:defensa talleres:central-cordoba estudiantes:newells madryn:lanus ind-rivadavia:union velez:river racing:platense riestra:barracas'],
  ['2027-10-31','tigre:independiente gimnasia-m:boca godoy-cruz:instituto gimnasia-lp:banfield belgrano:central san-lorenzo:atl-tucuman barracas:sarmiento racing:velez river:ind-rivadavia union:madryn lanus:estudiantes newells:talleres central-cordoba:huracan defensa:riestra platense:argentinos'],
  ['2027-11-07','atl-tucuman:barracas central:san-lorenzo banfield:talleres instituto:gimnasia-lp boca:godoy-cruz independiente:gimnasia-m platense:tigre riestra:central-cordoba huracan:newells belgrano:lanus estudiantes:union madryn:river ind-rivadavia:racing velez:argentinos defensa:sarmiento']
];

/* ===== Primera Nacional: 36 fechas. Acá está la primera rueda de cada zona (17 fechas); la 7 y la 25 son interzonales
   y la segunda rueda repite el orden con las localías invertidas ===== */
const PN_A = [
  'ferro:chaco arsenal:quilmes patronato:central-norte san-martin-sj:almagro excursionistas:moron all-boys:racing-cba aldosivi:mitre gimnasia-j:almirante temperley:agropecuario',
  'temperley:ferro agropecuario:gimnasia-j almirante:aldosivi mitre:all-boys racing-cba:excursionistas moron:san-martin-sj almagro:patronato central-norte:arsenal quilmes:chaco',
  'ferro:quilmes chaco:central-norte arsenal:almagro patronato:moron san-martin-sj:racing-cba excursionistas:mitre all-boys:almirante aldosivi:agropecuario gimnasia-j:temperley',
  'gimnasia-j:ferro temperley:aldosivi agropecuario:all-boys almirante:excursionistas mitre:san-martin-sj racing-cba:patronato moron:arsenal almagro:chaco central-norte:quilmes',
  'ferro:central-norte quilmes:almagro chaco:moron arsenal:racing-cba patronato:mitre san-martin-sj:almirante excursionistas:agropecuario all-boys:temperley aldosivi:gimnasia-j',
  'aldosivi:ferro gimnasia-j:all-boys temperley:excursionistas agropecuario:san-martin-sj almirante:patronato mitre:arsenal racing-cba:chaco moron:quilmes almagro:central-norte',
  'ferro:almagro central-norte:moron quilmes:racing-cba chaco:mitre arsenal:almirante patronato:agropecuario san-martin-sj:temperley excursionistas:gimnasia-j all-boys:aldosivi',
  'all-boys:ferro aldosivi:excursionistas gimnasia-j:san-martin-sj temperley:patronato agropecuario:arsenal almirante:chaco mitre:quilmes racing-cba:central-norte moron:almagro',
  'ferro:moron almagro:racing-cba central-norte:mitre quilmes:almirante chaco:agropecuario arsenal:temperley patronato:gimnasia-j san-martin-sj:aldosivi excursionistas:all-boys',
  'excursionistas:ferro all-boys:san-martin-sj aldosivi:patronato gimnasia-j:arsenal temperley:chaco agropecuario:quilmes almirante:central-norte mitre:almagro racing-cba:moron',
  'ferro:racing-cba moron:mitre almagro:almirante central-norte:agropecuario quilmes:temperley chaco:gimnasia-j arsenal:aldosivi patronato:all-boys san-martin-sj:excursionistas',
  'san-martin-sj:ferro excursionistas:patronato all-boys:arsenal aldosivi:chaco gimnasia-j:quilmes temperley:central-norte agropecuario:almagro almirante:moron mitre:racing-cba',
  'ferro:mitre racing-cba:almirante moron:agropecuario almagro:temperley central-norte:gimnasia-j quilmes:aldosivi chaco:all-boys arsenal:excursionistas patronato:san-martin-sj',
  'patronato:ferro san-martin-sj:arsenal excursionistas:chaco all-boys:quilmes aldosivi:central-norte gimnasia-j:almagro temperley:moron agropecuario:racing-cba almirante:mitre',
  'ferro:almirante mitre:agropecuario racing-cba:temperley moron:gimnasia-j almagro:aldosivi central-norte:all-boys quilmes:excursionistas chaco:san-martin-sj arsenal:patronato',
  'arsenal:ferro patronato:chaco san-martin-sj:quilmes excursionistas:central-norte all-boys:almagro aldosivi:moron gimnasia-j:racing-cba temperley:mitre agropecuario:almirante',
  'ferro:agropecuario almirante:temperley mitre:gimnasia-j racing-cba:aldosivi moron:all-boys almagro:excursionistas central-norte:san-martin-sj quilmes:patronato chaco:arsenal'
];
const PN_B = [
  'bolivar:los-andes tristan-suarez:san-martin-t cipolletti:rafaela estudiantes-rc:defensores estudiantes-ba:colegiales chacarita:maipu gimnasia-tiro:colon san-telmo:midland san-martin-f:atlanta',
  'san-martin-f:bolivar atlanta:san-telmo midland:gimnasia-tiro colon:chacarita maipu:estudiantes-ba colegiales:estudiantes-rc defensores:cipolletti rafaela:tristan-suarez san-martin-t:los-andes',
  'bolivar:san-martin-t los-andes:rafaela tristan-suarez:defensores cipolletti:colegiales estudiantes-rc:maipu estudiantes-ba:colon chacarita:midland gimnasia-tiro:atlanta san-telmo:san-martin-f',
  'san-telmo:bolivar san-martin-f:gimnasia-tiro atlanta:chacarita midland:estudiantes-ba colon:estudiantes-rc maipu:cipolletti colegiales:tristan-suarez defensores:los-andes rafaela:san-martin-t',
  'bolivar:rafaela san-martin-t:defensores los-andes:colegiales tristan-suarez:maipu cipolletti:colon estudiantes-rc:midland estudiantes-ba:atlanta chacarita:san-martin-f gimnasia-tiro:san-telmo',
  'gimnasia-tiro:bolivar san-telmo:chacarita san-martin-f:estudiantes-ba atlanta:estudiantes-rc midland:cipolletti colon:tristan-suarez maipu:los-andes colegiales:san-martin-t defensores:rafaela',
  'bolivar:defensores rafaela:colegiales san-martin-t:maipu los-andes:colon tristan-suarez:midland cipolletti:atlanta estudiantes-rc:san-martin-f estudiantes-ba:san-telmo chacarita:gimnasia-tiro',
  'chacarita:bolivar gimnasia-tiro:estudiantes-ba san-telmo:estudiantes-rc san-martin-f:cipolletti atlanta:tristan-suarez midland:los-andes colon:san-martin-t maipu:rafaela colegiales:defensores',
  'bolivar:colegiales defensores:maipu rafaela:colon san-martin-t:midland los-andes:atlanta tristan-suarez:san-martin-f cipolletti:san-telmo estudiantes-rc:gimnasia-tiro estudiantes-ba:chacarita',
  'estudiantes-ba:bolivar chacarita:estudiantes-rc gimnasia-tiro:cipolletti san-telmo:tristan-suarez san-martin-f:los-andes atlanta:san-martin-t midland:rafaela colon:defensores maipu:colegiales',
  'bolivar:maipu colegiales:colon defensores:midland rafaela:atlanta san-martin-t:san-martin-f los-andes:san-telmo tristan-suarez:gimnasia-tiro cipolletti:chacarita estudiantes-rc:estudiantes-ba',
  'estudiantes-rc:bolivar estudiantes-ba:cipolletti chacarita:tristan-suarez gimnasia-tiro:los-andes san-telmo:san-martin-t san-martin-f:rafaela atlanta:defensores midland:colegiales colon:maipu',
  'bolivar:colon maipu:midland colegiales:atlanta defensores:san-martin-f rafaela:san-telmo san-martin-t:gimnasia-tiro los-andes:chacarita tristan-suarez:estudiantes-ba cipolletti:estudiantes-rc',
  'cipolletti:bolivar estudiantes-rc:tristan-suarez estudiantes-ba:los-andes chacarita:san-martin-t gimnasia-tiro:rafaela san-telmo:defensores san-martin-f:colegiales atlanta:maipu midland:colon',
  'bolivar:midland colon:atlanta maipu:san-martin-f colegiales:san-telmo defensores:gimnasia-tiro rafaela:chacarita san-martin-t:estudiantes-ba los-andes:estudiantes-rc tristan-suarez:cipolletti',
  'tristan-suarez:bolivar cipolletti:los-andes estudiantes-rc:san-martin-t estudiantes-ba:rafaela chacarita:defensores gimnasia-tiro:colegiales san-telmo:maipu san-martin-f:colon atlanta:midland',
  'bolivar:atlanta midland:san-martin-f colon:san-telmo maipu:gimnasia-tiro colegiales:chacarita defensores:estudiantes-ba rafaela:estudiantes-rc san-martin-t:cipolletti los-andes:tristan-suarez'
];
/* Interzonales (zona A : zona B). La localía de la fecha 7 solo está confirmada para Rafaela – Aldosivi:
   si sale otra, se invierte el par acá. El id del partido no depende de la localía. */
const PN_INTER = 'mitre:cipolletti almirante:tristan-suarez temperley:los-andes san-martin-sj:maipu ferro:atlanta patronato:colon quilmes:san-telmo arsenal:midland gimnasia-j:san-martin-t almagro:chacarita agropecuario:bolivar all-boys:defensores moron:estudiantes-ba aldosivi:rafaela excursionistas:colegiales racing-cba:estudiantes-rc central-norte:gimnasia-tiro chaco:san-martin-f';
const INTER_LOCAL_B = ['aldosivi'];   // en la fecha 7 es local el equipo de la zona B
const INTER_OK = ['aldosivi'];        // cruces con la localía confirmada
function primeraNacional() {
  const rueda = inv => { const r = PN_A.map((a, i) => pares(a + ' ' + PN_B[i]).map(([h, a2]) => inv ? { h: a2, a: h } : { h, a: a2 }));
    const n = inv ? 25 : 7;
    r.splice(6, 0, pares(PN_INTER).map(([x, y]) => { const b = INTER_LOCAL_B.includes(x) !== inv;
      return Object.assign({ id: `PN-${n}-inter-${x}`, h: b ? y : x, a: b ? x : y, iz: true }, INTER_OK.includes(x) ? {} : { lc: true }); }));
    return r; };
  // Solo está confirmado el arranque (fin de semana del 6 de febrero): el resto de las fechas se estima de a una por semana
  return rueda(false).concat(rueda(true)).map((ps, i) => fecha(i + 1, dias('2027-02-07', 7 * i), ps, i > 0));
}

/* ===== Copa Argentina: los 32 cruces en el orden del cuadro (1-2, 3-4... se cruzan en 16avos) ===== */
const CA = 'san-lorenzo:kimberley instituto:moron velez:san-martin-f central:douglas lanus:olimpo defensa:colon riestra:gimnasia-j platense:berazategui '
  + 'racing:cipolletti gimnasia-m:midland sarmiento:maipu gimnasia-lp:excursionistas belgrano:sacachispas union:temperley central-cordoba:camioneros river:sol-america '
  + 'boca:atenas atl-tucuman:bolivar godoy-cruz:colegiales talleres:lujan estudiantes:arsenal aldosivi:almirante ind-rivadavia:tristan-suarez independiente:def-ramallo '
  + 'argentinos:italiano barracas:atlanta madryn:gimnasia-tiro banfield:talleres-re newells:canuelas tigre:alvarado estudiantes-rc:ferro huracan:gim-chivilcoy';

/* ===== CONMEBOL: cruces de las fases previas; local en la ida primero. Horarios en hora argentina ===== */
const m = (d, t, s, ci) => Object.assign({ d }, t ? { t } : {}, s ? { s } : {}, ci ? { ci } : {});
const LIB = {
  previas: {
    F1: [['real-potosi','melgar'], ['la-guaira','nacional-uy'], ['recoleta','u-catolica-ec']],
    F2: [['coquimbo','america-cali'], ['W:F1-1','athletico-pr'], ['W:F1-2','tachira'], ['aucas','mvd-city'], ['W:F1-3','libertad'], ['ind-rivadavia','the-strongest'], ['sport-huancayo','atl-nacional'], ['everton-ch','santos']],
    F3: [['W:F2-1','W:F2-8'], ['W:F2-2','W:F2-7'], ['W:F2-3','W:F2-6'], ['W:F2-4','W:F2-5']]
  },
  meta: {
    'LIB-F1-1-i': m('2027-02-02','21:30','Víctor Agustín Ugarte','Potosí'), 'LIB-F1-1-v': m('2027-02-09','21:30','Monumental UNSA','Arequipa'),
    'LIB-F1-2-i': m('2027-02-04','21:30','Olímpico UCV','Caracas'), 'LIB-F1-2-v': m('2027-02-11','21:30','Gran Parque Central','Montevideo'),
    'LIB-F1-3-i': m('2027-02-03','21:00','Defensores del Chaco','Asunción'), 'LIB-F1-3-v': m('2027-02-10','21:00','Olímpico Atahualpa','Quito'),
    'LIB-F2-1-i': m('2027-02-17','21:30','Francisco Sánchez Rumoroso','Coquimbo'), 'LIB-F2-1-v': m('2027-02-24','21:30','Pascual Guerrero','Cali'),
    'LIB-F2-2-i': m('2027-02-16'), 'LIB-F2-2-v': m('2027-02-23','19:00','Arena da Baixada','Curitiba'),
    'LIB-F2-3-i': m('2027-02-17'), 'LIB-F2-3-v': m('2027-02-24','19:00','Pueblo Nuevo','San Cristóbal'),
    'LIB-F2-4-i': m('2027-02-18','19:00','Gonzalo Pozo','Quito'), 'LIB-F2-4-v': m('2027-02-25','19:00','Centenario','Montevideo'),
    'LIB-F2-5-i': m('2027-02-16'), 'LIB-F2-5-v': m('2027-02-23','21:30','La Huerta','Asunción'),
    'LIB-F2-6-i': m('2027-02-16','21:30','Malvinas Argentinas','Mendoza'), 'LIB-F2-6-v': m('2027-02-23','21:30','Hernando Siles','La Paz'),
    'LIB-F2-7-i': m('2027-02-18','21:00','IPD de Huancayo','Huancayo'), 'LIB-F2-7-v': m('2027-02-25','21:00','Atanasio Girardot','Medellín'),
    'LIB-F2-8-i': m('2027-02-16','21:30','Sausalito','Viña del Mar'), 'LIB-F2-8-v': m('2027-02-23','21:30','Vila Belmiro','Santos')
  }
};
/* [local en la ida, visitante, día ida, hora argentina, estadio y ciudad de la ida, estadio y ciudad de la vuelta]; la vuelta es 7 días después a la misma hora */
const SUD = [
  ['nacional-potosi','aurora','24','19:00','Víctor Agustín Ugarte','Potosí','Félix Capriles','Cochabamba'],
  ['guabira','oriente','25','19:00','Gilberto Parada','Montero','Ramón Aguilera Costas','Santa Cruz de la Sierra'],
  ['u-catolica-ch','la-serena','25','19:00','Claro Arena','Santiago','',''],
  ['nublense','limache','23','19:00','Nelson Oyarzún','Chillán','',''],
  ['medellin','once-caldas','23','21:30','Atanasio Girardot','Medellín','Palogrande','Manizales'],
  ['dep-cali','bucaramanga','25','23:00','Deportivo Cali','Palmira','Américo Montanini','Bucaramanga'],
  ['libertad-ec','ldu','23','23:00','Alejandro Serrano Aguilar','Cuenca','Rodrigo Paz Delgado','Quito'],
  ['guayaquil-city','barcelona-sc','24','21:30','Christian Benítez Betancourt','Guayaquil','Banco Pichincha','Guayaquil'],
  ['guarani','cerro-porteno','24','21:30','Defensores del Chaco','Asunción','La Nueva Olla','Asunción'],
  ['ameliano','trinidense','23','21:30','Defensores del Chaco','Asunción','Defensores del Chaco','Asunción'],
  ['cienciano','sporting-cristal','24','23:00','Inca Garcilaso de la Vega','Cusco','Nacional del Perú','Lima'],
  ['cusco','garcilaso','25','23:00','Inca Garcilaso de la Vega','Cusco','Inca Garcilaso de la Vega','Cusco'],
  ['wanderers','maldonado','25','21:30','Parque Alfredo Víctor Viera','Montevideo','Domingo Burgueño','Maldonado'],
  ['albion','racing-uy','24','19:00','Centenario','Montevideo','Centenario','Montevideo'],
  ['u-central-ve','portuguesa-ve','25','19:00','Olímpico UCV','Caracas','Olímpico UCV','Caracas'],
  ['est-merida','puerto-cabello','23','19:00','Metropolitano de Mérida','Mérida','Misael Delgado','Valencia']
];
const metaSud = {}; SUD.forEach(([, , d, t, s, ci, s2, ci2], i) => { const ida = '2027-02-' + d;
  metaSud[`SUD-P-${i + 1}-i`] = m(ida, t, s, ci); metaSud[`SUD-P-${i + 1}-v`] = m(dias(ida, 7), t, s2, ci2); });

const base = x => Object.assign({ oficial: true, ts: TS }, x);
const O = {
  fx: {
    LPF: base({ zonas: zonas('LPF'), fechas: LPF.map(([d, ps], i) => fecha(i + 1, d, pares(ps).map(([h, a]) => ({ h, a })))) }),
    PN: base({ zonas: zonas('PN'), fechas: primeraNacional() }),
    CA: base({ cuadro: pares(CA), meta: {} }),
    LIB: base(LIB),
    SUD: base({ previas: { P: SUD.map(x => [x[0], x[1]]) }, meta: metaSud })
  },
  res: { AFA: { 'AFA-TC': { l: 0, v: 4, e: 'F' } } }   // Trofeo de Campeones 2026: Belgrano 0 - 4 River (19/12/2026)
};

/* ===== Promedios: puntos de 2025 y 2026. Para 2027 ya no cuenta 2024. Todos jugaron 32 partidos por temporada;
   Gimnasia de Mendoza ascendió para 2026. Godoy Cruz y Deportivo Madryn arrancan de cero. ===== */
const PROM = 'central:66:62 boca:62:63 argentinos:57:60 river:53:55 ind-rivadavia:43:57 lanus:50:50 barracas:49:47 velez:40:56 '
  + 'gimnasia-lp:38:57 independiente:47:47 san-lorenzo:51:41 huracan:47:44 instituto:34:55 racing:53:36 estudiantes:42:47 tigre:49:39 '
  + 'belgrano:37:49 defensa:38:47 gimnasia-m::41 union:39:42 sarmiento:35:40 riestra:52:23 talleres:34:39 newells:33:38 platense:35:36 '
  + 'central-cordoba:42:27 banfield:35:33 atl-tucuman:34:32';
O.prom = { LPF: { oficial: true, ts: TS, base: Object.fromEntries(pares(PROM).map(([id, a, b]) => [id, { pts: +a + +b, pj: a ? 64 : 32 }])) } };
/* Vale la base oficial, salvo que el administrador haya cargado una después */
O.promedios = (c, doc) => { const b = O.prom[c] || null; return doc && (!b || (doc.ts || 0) > b.ts) ? doc : b; };

/* Firestore no acepta listas dentro de listas: los cruces se guardan como texto y se arman al leer */
const LISTAS = ['cuadro', 'previas', 'playoffs', 'octavos'];
O.leer = doc => { if (!doc) return null; const o = Object.assign({}, doc); LISTAS.forEach(k => { if (typeof o[k] === 'string') o[k] = JSON.parse(o[k]); }); return o; };
/* Lo oficial + lo que cargó el administrador */
O.fixture = (c, doc) => { const b = O.fx[c] || null, d = O.leer(doc); if (!d || !b) return d || b;
  const o = Object.assign({}, b, d); ['meta', 'clasif', 'set'].forEach(k => { if (b[k] || d[k]) o[k] = Object.assign({}, b[k], d[k]); }); return o; };
O.resultados = (c, mapa) => Object.assign({}, O.res[c], mapa);
/* Al guardar, solo va a la nube lo que cambia respecto de lo oficial: así una corrección de este archivo no queda tapada */
O.paraGuardar = (c, fx) => { const b = O.fx[c] || {}, o = {}, igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  Object.entries(fx).forEach(([k, v]) => { if (v === undefined || (k !== 'ts' && igual(v, b[k]))) return;
    if (k === 'meta' && b.meta) v = Object.fromEntries(Object.entries(v).filter(([id, x]) => !igual(x, b.meta[id])));
    o[k] = LISTAS.includes(k) ? JSON.stringify(v) : v; });
  return o; };
window.TABLON_OFICIAL = O;
})();
