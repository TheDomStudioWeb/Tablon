/* Tablón · datos base de la temporada 2027 (equipos definitivos al 22/12/2026; los fixtures y cuadros oficiales están en oficial.js).
   Club: id, n nombre, c sigla, ci ciudad, pr provincia, e estadio, cap capacidad, f fundación, a apodo,
         col [color1,color2] (null = sin dato), r rating de juego (solo para el simulador, no es un dato real).
   Fuentes de estadios y capacidades: tablas de equipos de Wikipedia 2026 (LPF, Primera Nacional, Federal A). */
(function(){
const C = (id,n,c,ci,pr,e,cap,f,a,col,r,x) => Object.assign({id,n,c,ci,pr,e,cap,f,a,col,r},x||{});

const LPF = [
 C('argentinos','Argentinos Juniors','ARG','La Paternal, CABA','Ciudad de Buenos Aires','Diego Armando Maradona',25000,1904,'El Bicho',['#D50A1E','#FFFFFF'],76),
 C('atl-tucuman','Atlético Tucumán','ATU','San Miguel de Tucumán','Tucumán','Monumental José Fierro',32700,1902,'El Decano',['#7CC0EA','#FFFFFF'],71),
 C('banfield','Banfield','BAN','Banfield','Buenos Aires','Florencio Sola',21820,1896,'El Taladro',['#00843D','#FFFFFF'],70),
 C('barracas','Barracas Central','BAR','Barracas, CABA','Ciudad de Buenos Aires','Claudio «Chiqui» Tapia',4400,1904,'El Guapo',['#D50A1E','#FFFFFF'],70),
 C('belgrano','Belgrano','BEL','Córdoba','Córdoba','Julio César Villagra',30000,1905,'El Pirata',['#7CC0EA','#0A0A0A'],78),
 C('boca','Boca Juniors','BOC','La Boca, CABA','Ciudad de Buenos Aires','Alberto J. Armando «La Bombonera»',54000,1905,'Xeneize',['#0B3D91','#F6C500'],84),
 C('central-cordoba','Central Córdoba (SdE)','CCO','Santiago del Estero','Santiago del Estero','Único Madre de Ciudades',34000,1919,'El Ferroviario',['#0A0A0A','#FFFFFF'],68),
 C('defensa','Defensa y Justicia','DYJ','Florencio Varela','Buenos Aires','Norberto «Tito» Tomaghello',12000,1935,'El Halcón',['#F6C500','#00843D'],72),
 C('riestra','Deportivo Riestra','RIE','Nueva Pompeya, CABA','Ciudad de Buenos Aires','Guillermo Laza',3000,1931,'El Malevo',['#0A0A0A','#FFFFFF'],67),
 C('estudiantes','Estudiantes (LP)','EST','La Plata','Buenos Aires','Jorge Luis Hirschi',30000,1905,'El Pincha',['#D50A1E','#FFFFFF'],78),
 C('gimnasia-lp','Gimnasia y Esgrima (LP)','GIM','La Plata','Buenos Aires','Juan Carmelo Zerillo',26544,1887,'El Lobo',['#1B2A6B','#FFFFFF'],71),
 C('gimnasia-m','Gimnasia y Esgrima (Mendoza)','GEM','Mendoza','Mendoza','Víctor Legrotaglie',11000,1908,'El Lobo mendocino',['#0A0A0A','#FFFFFF'],67),
 C('huracan','Huracán','HUR','Parque Patricios, CABA','Ciudad de Buenos Aires','Tomás Adolfo Ducó',48314,1908,'El Globo',['#FFFFFF','#D50A1E'],73),
 C('independiente','Independiente','IND','Avellaneda','Buenos Aires','Libertadores de América – Ricardo E. Bochini',52853,1905,'El Rojo',['#D50A1E','#FFFFFF'],77),
 C('ind-rivadavia','Independiente Rivadavia','CSIR','Mendoza','Mendoza','Bautista Gargantini',24000,1913,'La Lepra mendocina',['#1B2A6B','#FFFFFF'],72),
 C('instituto','Instituto','INS','Córdoba','Córdoba','Juan Domingo Perón',26535,1918,'La Gloria',['#D50A1E','#FFFFFF'],70),
 C('lanus','Lanús','LAN','Lanús','Buenos Aires','Ciudad de Lanús – Néstor Díaz Pérez',47090,1915,'El Granate',['#7B1E2B','#FFFFFF'],77),
 C('newells',"Newell's Old Boys",'NOB','Rosario','Santa Fe','Marcelo Bielsa',38095,1903,'La Lepra',['#D50A1E','#0A0A0A'],71),
 C('platense','Platense','PLA','Florida, Vicente López','Buenos Aires','Ciudad de Vicente López',22530,1905,'El Calamar',['#5A3A22','#FFFFFF'],71),
 C('racing','Racing Club','RAC','Avellaneda','Buenos Aires','Presidente Perón «El Cilindro»',55880,1903,'La Academia',['#7CC0EA','#FFFFFF'],80),
 C('river','River Plate','RIV','Núñez, CABA','Ciudad de Buenos Aires','Monumental',83196,1901,'El Millonario',['#FFFFFF','#D50A1E'],84),
 C('central','Rosario Central','CEN','Rosario','Santa Fe','Gigante de Arroyito',41654,1889,'El Canalla',['#1B3A8C','#F6C500'],78),
 C('san-lorenzo','San Lorenzo','SLO','Bajo Flores, CABA','Ciudad de Buenos Aires','Pedro Bidegain «Nuevo Gasómetro»',39494,1908,'El Ciclón',['#1B2A6B','#D50A1E'],72),
 C('sarmiento','Sarmiento (Junín)','SAR','Junín','Buenos Aires','Eva Perón',19000,1911,'El Verde',['#00843D','#FFFFFF'],66),
 C('talleres','Talleres','TAL','Córdoba','Córdoba','Mario Alberto Kempes',57000,1913,'La T',['#1B2A6B','#FFFFFF'],75),
 C('tigre','Tigre','TIG','Victoria','Buenos Aires','José Dellagiovanna',26282,1902,'El Matador',['#1B2A6B','#D50A1E'],72),
 C('union','Unión','UNI','Santa Fe','Santa Fe','15 de Abril',22852,1907,'El Tatengue',['#D50A1E','#FFFFFF'],72),
 C('velez','Vélez Sarsfield','VEL','Liniers, CABA','Ciudad de Buenos Aires','José Amalfitani',49540,1910,'El Fortín',['#FFFFFF','#1B3A8C'],76),
 C('godoy-cruz','Godoy Cruz','GOD','Godoy Cruz','Mendoza','Feliciano Gambarte',21000,1921,'El Tomba',['#1B3A8C','#FFFFFF'],68), // campeón Primera Nacional 2026 (3-1 a Tristán Suárez, 15/11/2026)
 C('madryn','Deportivo Madryn','MAD','Puerto Madryn','Chubut','Abel Sastre',8000,1924,'El Aurinegro',['#0A0A0A','#F6C500'],66) // ganador del Reducido 2026 (final con Colón, 19/12/2026): primera vez en Primera
];

/* Primera Nacional 2027: zonas del sorteo oficial (22/12/2026).
   Bajaron de Primera Aldosivi y Estudiantes RC. Subieron San Martín de Formosa y Cipolletti (Federal A), Excursionistas y Arsenal (B Metro).
   Se fueron Godoy Cruz y Deportivo Madryn (a Primera), Acassuso, San Miguel y Nueva Chicago (a la B Metro) y Güemes (al Federal A). */
const PN_A = [
 C('almagro','Almagro','ALG','José Ingenieros','Buenos Aires','Tres de Febrero',12500,null,null,null,59),
 C('moron','Deportivo Morón','MOR','Morón','Buenos Aires','Nuevo Francisco Urbano',32000,null,null,['#D50A1E','#FFFFFF'],63),
 C('all-boys','All Boys','ALL','Floresta, CABA','Ciudad de Buenos Aires','Islas Malvinas',12199,null,null,['#FFFFFF','#0A0A0A'],60),
 C('excursionistas','Excursionistas','EXC','Bajo Belgrano, CABA','Ciudad de Buenos Aires','Excursionistas',null,null,'El Verde',['#00843D','#FFFFFF'],57),
 C('ferro','Ferro Carril Oeste','FER','Caballito, CABA','Ciudad de Buenos Aires','Ricardo Etcheverri',24442,null,null,['#00843D','#FFFFFF'],65),
 C('temperley','Temperley','TEM','Temperley','Buenos Aires','Alfredo Beranger',13000,null,null,['#7CC0EA','#FFFFFF'],63),
 C('almirante','Almirante Brown','ALM','Isidro Casanova','Buenos Aires','Fragata Presidente Sarmiento',25000,null,null,['#F6C500','#0A0A0A'],61),
 C('agropecuario','Agropecuario Argentino','AGR','Carlos Casares','Buenos Aires','Ofelia Rosenzuaig',8000,null,null,null,59),
 C('racing-cba','Racing (Córdoba)','RCO','Córdoba','Córdoba','Miguel Sancho',15000,null,null,['#7CC0EA','#FFFFFF'],59),
 C('quilmes','Quilmes','QUI','Quilmes','Buenos Aires','Centenario',35200,null,null,['#FFFFFF','#1B3A8C'],61),
 C('central-norte','Central Norte','CNO','Salta','Salta','Padre Ernesto Martearena',20408,null,null,['#0A0A0A','#FFFFFF'],58),
 C('chaco','Chaco For Ever','CFE','Resistencia','Chaco','Juan Alberto García',23000,null,null,['#0A0A0A','#FFFFFF'],59),
 C('san-martin-sj','San Martín (San Juan)','SMJ','San Juan','San Juan','Ingeniero Hilario Sánchez',26500,null,null,['#00843D','#0A0A0A'],63),
 C('gimnasia-j','Gimnasia y Esgrima (Jujuy)','GEJ','San Salvador de Jujuy','Jujuy','23 de Agosto',23200,null,null,['#FFFFFF','#1B3A8C'],61),
 C('arsenal','Arsenal (Sarandí)','ARS','Sarandí, Avellaneda','Buenos Aires','Julio Humberto Grondona',16300,1957,'El Arse',['#7CC0EA','#D50A1E'],60),
 C('patronato','Patronato','PAT','Paraná','Entre Ríos','Presbítero Bartolomé Grella',22000,null,null,['#D50A1E','#0A0A0A'],60),
 C('aldosivi','Aldosivi','ALD','Mar del Plata','Buenos Aires','José María Minella',35180,null,'El Tiburón',['#00843D','#F6C500'],66),
 C('mitre','Mitre (SdE)','MIT','Santiago del Estero','Santiago del Estero','José y Antonio Castiglione',10500,null,null,['#F6C500','#0A0A0A'],59)
];
const PN_B = [
 C('chacarita','Chacarita Juniors','CHA','Villa Maipú, San Martín','Buenos Aires','Chacarita Juniors',19000,null,null,['#D50A1E','#0A0A0A'],59),
 C('estudiantes-rc','Estudiantes (Río Cuarto)','ERC','Río Cuarto','Córdoba','Ciudad de Río Cuarto Antonio Candini',12000,null,null,['#7CC0EA','#FFFFFF'],65),
 C('defensores','Defensores de Belgrano','DEF','Núñez, CABA','Ciudad de Buenos Aires','Juan Pasquale',9000,null,null,['#D50A1E','#0A0A0A'],60),
 C('colegiales','Colegiales','CLG','Florida Oeste','Buenos Aires','Libertarios Unidos',6500,null,null,null,58),
 C('atlanta','Atlanta','ATL','Villa Crespo, CABA','Ciudad de Buenos Aires','Don León Kolbowski',14000,null,null,['#F6C500','#1B3A8C'],63),
 C('los-andes','Los Andes','LAD','Lomas de Zamora','Buenos Aires','Eduardo Gallardón',38000,null,null,['#D50A1E','#FFFFFF'],59),
 C('tristan-suarez','Tristán Suárez','TSU','Tristán Suárez','Buenos Aires','20 de Octubre',15000,null,null,null,64),
 C('bolivar','Ciudad de Bolívar','BOL','San Carlos de Bolívar','Buenos Aires','Municipal Eva Perón',4000,null,null,null,58),
 C('estudiantes-ba','Estudiantes (Caseros)','EBA','Caseros','Buenos Aires','Ciudad de Caseros',16740,null,null,['#0A0A0A','#FFFFFF'],60),
 C('san-telmo','San Telmo','STE','Dock Sud','Buenos Aires','Osvaldo Baletto',2000,null,null,['#7CC0EA','#FFFFFF'],58),
 C('gimnasia-tiro','Gimnasia y Tiro','GYT','Salta','Salta','Gigante del Norte',24300,null,null,null,59),
 C('san-martin-f','San Martín (Formosa)','SMF','Formosa','Formosa','17 de Octubre',null,null,'Campeón Federal A 2026',null,58),
 C('maipu','Deportivo Maipú','DMA','Maipú','Mendoza','Omar Higinio Sperdutti',8000,null,null,null,61),
 C('san-martin-t','San Martín (Tucumán)','SMT','San Miguel de Tucumán','Tucumán','La Ciudadela',30250,null,null,['#D50A1E','#FFFFFF'],65),
 C('midland','Ferrocarril Midland','MID','Libertad, Merlo','Buenos Aires','Ciudad de Libertad',9000,null,null,null,58),
 C('colon','Colón','COL','Santa Fe','Santa Fe','Brigadier Estanislao López',40000,null,null,['#D50A1E','#0A0A0A'],64),
 C('rafaela','Atlético de Rafaela','RAF','Rafaela','Santa Fe','Nuevo Monumental',16000,null,null,['#7CC0EA','#FFFFFF'],60),
 C('cipolletti','Cipolletti','CIP','Cipolletti','Río Negro','La Visera de Cemento',null,null,'El Albinegro',['#0A0A0A','#FFFFFF'],58)
];

/* Federal A 2027: los 36 equipos están confirmados; las ZONAS son una estimación por cercanía hasta que las publique el Consejo Federal.
   Ascendieron del Regional Amateur Altos Hornos Zapla, Juventud Unida de Gualeguaychú, Huracán de Ingeniero White y Pacífico de General Alvear. */
const SIG = n => { const w=n.replace(/\(.*\)/,'').normalize('NFD').replace(/[\u0300-\u036f.]/g,'').split(/\s+/).filter(x=>x&&!/^(de|del|la|el|y|los|las)$/i.test(x));
  return (w.length>1 ? w.slice(0,3).map(x=>x[0]).join('') : w[0].slice(0,3)).toUpperCase(); };
const F = (id,n,ci,e,r,col) => C(id,n,SIG(n),ci,'',e,null,null,null,col||null,r||54);
const FED = {
 '1':[F('def-ramallo','Defensores de Belgrano (Villa Ramallo)','Villa Ramallo','Salomón Boeseldín',55),
      F('douglas','Douglas Haig','Pergamino','Miguel Morales',55),
      F('linqueno','El Linqueño','Lincoln','Leonardo Costa',53),
      F('gim-chivilcoy','Gimnasia y Esgrima (Chivilcoy)','Chivilcoy','José María Paz',54),
      F('gim-cdu','Gimnasia y Esgrima (C. del Uruguay)','Concepción del Uruguay','Manuel y Ramón Núñez',54),
      F('ind-chivilcoy','Independiente (Chivilcoy)','Chivilcoy','Raúl Orlando Lungarzo',53),
      F('las-parejas','Sportivo Las Parejas','Las Parejas','Fortaleza del Lobo',54),
      F('escobar','Atlético Escobar','Ingeniero Maschwitz','Armenia',53),
      F('juv-unida-g','Juventud Unida (Gualeguaychú)','Gualeguaychú','A definir',53)],
 '2':[F('mitre-posadas','Bartolomé Mitre (Posadas)','Posadas','Ernesto «Tito» Cucchiaroni',53),
      F('boca-unidos','Boca Unidos','Corrientes','José Antonio Romero Feris',55),
      F('vilelas','Defensores de Vilelas','Puerto Vilelas','Estadio Vilelas',52),
      F('juv-antoniana','Juventud Antoniana','Salta','Fray Honorato Pistoia',55),
      F('sarmiento-banda','Sarmiento (La Banda)','La Banda','Ciudad de La Banda',53),
      F('sol-america','Sol de América (Formosa)','Formosa','Sol de América',52),
      C('guemes','Güemes (SdE)','GUE','Santiago del Estero','Santiago del Estero','Arturo Miranda',15000,null,null,null,57),
      F('9-julio','9 de Julio (Rafaela)','Rafaela','Germán Solterman',55),
      F('zapla','Altos Hornos Zapla','Palpalá','A definir',53)],
 '3':[F('arg-monte-maiz','Argentino (Monte Maíz)','Monte Maíz','Modesto Marrone',54),
      F('atenas','Atenas (Río Cuarto)','Río Cuarto','9 de Julio',53),
      F('rincon','Deportivo Rincón','Rincón de los Sauces','Elías Moisés Gómez',52),
      F('fadep','FADEP','Russell, Maipú','Predio Social y Deportivo FADEP',53),
      F('huracan-lh','Huracán Las Heras','Las Heras','General San Martín',55),
      F('juv-unida','Juventud Unida Universitario','San Luis','Mario Diez',54),
      F('ac-san-martin','A. C. San Martín (Mendoza)','San Martín, Mendoza','Libertador General San Martín',55),
      F('sp-belgrano','Sportivo Belgrano','San Francisco','Oscar Boero',55),
      F('pacifico','Pacífico (General Alvear)','General Alvear','A definir',53)],
 '4':[F('alvarado','Alvarado','Mar del Plata','José María Minella',55),
      F('circulo','Círculo Deportivo','Cte. Nicanor Otamendi','Guillermo Trama',52),
      F('germinal','Germinal','Rawson','El Fortín',53),
      F('guillermo-brown','Guillermo Brown','Puerto Madryn','Raúl Conti',54),
      F('kimberley','Kimberley','Mar del Plata','José Alberto Valle',53),
      F('olimpo','Olimpo','Bahía Blanca','Roberto Natalio Carminatti',56),
      F('villa-mitre','Villa Mitre','Bahía Blanca','El Fortín',55),
      F('costa-brava','Costa Brava','General Pico','Nuevo Pacaembú',53),
      F('huracan-iw','Huracán (Ingeniero White)','Ingeniero White','A definir',53)]
};

const CLASICOS_LPF = [['boca','river'],['racing','independiente'],['newells','central'],['estudiantes','gimnasia-lp'],
 ['san-lorenzo','huracan'],['belgrano','talleres'],['banfield','lanus'],['ind-rivadavia','gimnasia-m'],['argentinos','platense'],
 ['atl-tucuman','central-cordoba'],['barracas','riestra'],['defensa','sarmiento'],['instituto','union'],['tigre','velez'],
 ['godoy-cruz','madryn']];

/* ===== Copas ===== */
/* Copa Argentina 2027: 64 clasificados (Boletín AFA 6812 y tablas finales 2026).
   Clubes de la Primera B y la Primera C que no están en las ligas de Tablón: */
const COPA_EXTRAS = [
 C('italiano','Sportivo Italiano','SPI','Ciudad Evita','Buenos Aires','República de Italia',null,null,null,null,55),
 C('talleres-re','Talleres (Remedios de Escalada)','TRE','Remedios de Escalada','Buenos Aires','Talleres',null,null,null,null,55),
 C('camioneros','Deportivo Camioneros','CAM','Esteban Echeverría','Buenos Aires','Hugo Moyano',null,null,null,null,55),
 C('lujan','Luján','LUJ','Luján','Buenos Aires','Luján',null,null,null,null,52),
 C('berazategui','Berazategui','BER','Berazategui','Buenos Aires','Berazategui',null,null,null,null,52),
 C('canuelas','Cañuelas','CAÑ','Cañuelas','Buenos Aires','Cañuelas',null,null,null,null,52),
 C('sacachispas','Sacachispas','SAC','Villa Soldati, CABA','Ciudad de Buenos Aires','Roberto Larrosa',null,null,'El Lila',['#6B3FA0','#FFFFFF'],52)
];
/* Clubes de otros países (Libertadores / Sudamericana). pais: código de 3 letras */
const X = (id,n,c,pais,ci,col,r) => C(id,n,c,ci,'',null,null,null,null,col||null,r||70,{pais});
const EXTRANJEROS = [
 X('palmeiras','Palmeiras','PAL','BRA','São Paulo',['#006437','#FFFFFF'],84), X('flamengo','Flamengo','FLA','BRA','Río de Janeiro',['#C8102E','#0A0A0A'],85),
 X('fluminense','Fluminense','FLU','BRA','Río de Janeiro',['#7A1E3A','#00843D'],80), X('cruzeiro','Cruzeiro','CRU','BRA','Belo Horizonte',['#1B3A8C','#FFFFFF'],79),
 X('bahia','Bahia','BAH','BRA','Salvador',['#1B3A8C','#D50A1E'],77), X('athletico-pr','Athletico Paranaense','CAP','BRA','Curitiba',['#D50A1E','#0A0A0A'],77),
 X('gremio','Grêmio','GRE','BRA','Porto Alegre',['#4DA6E0','#0A0A0A'],77), X('santos','Santos','SAN','BRA','Santos',['#FFFFFF','#0A0A0A'],76),
 X('bragantino','Red Bull Bragantino','RBB','BRA','Bragança Paulista',['#FFFFFF','#D50A1E'],75), X('vasco','Vasco da Gama','VAS','BRA','Río de Janeiro',['#0A0A0A','#FFFFFF'],75),
 X('atl-mineiro','Atlético Mineiro','CAM','BRA','Belo Horizonte',['#0A0A0A','#FFFFFF'],77), X('sao-paulo','São Paulo','SPA','BRA','São Paulo',['#D50A1E','#0A0A0A'],77),
 X('corinthians','Corinthians','COR','BRA','São Paulo',['#0A0A0A','#FFFFFF'],76), X('coritiba','Coritiba','CFC','BRA','Curitiba',['#00843D','#FFFFFF'],71),
 X('the-strongest','The Strongest','STR','BOL','La Paz',['#F6C500','#0A0A0A'],67), X('real-potosi','Real Potosí','RPO','BOL','Potosí',null,62),
 X('u-catolica-ch','Universidad Católica (Chile)','UCC','CHI','Santiago',['#FFFFFF','#1B3A8C'],70),
 X('america-cali','América de Cali','AME','COL','Cali',['#D50A1E','#FFFFFF'],70), X('santa-fe','Independiente Santa Fe','SFE','COL','Bogotá',['#D50A1E','#FFFFFF'],69),
 X('libertad-ec','Libertad (Ecuador)','LFC','ECU','Loja',null,62), X('guayaquil-city','Guayaquil City','GCI','ECU','Guayaquil',['#7CC0EA','#FFFFFF'],62),
 X('ldu','Liga de Quito','LDU','ECU','Quito',['#FFFFFF','#1B2A6B'],74), X('aucas','Aucas','AUC','ECU','Quito',['#F6C500','#D50A1E'],65), X('barcelona-sc','Barcelona SC','BSC','ECU','Guayaquil',['#F6C500','#0A0A0A'],70),
 X('trinidense','Sportivo Trinidense','TRI','PAR','Asunción',null,62), X('cerro-porteno','Cerro Porteño','CCP','PAR','Asunción',['#1B3A8C','#D50A1E'],71), X('guarani','Guaraní','GUA','PAR','Asunción',['#F6C500','#0A0A0A'],65),
 X('garcilaso','Deportivo Garcilaso','DGA','PER','Cusco',['#7CC0EA','#FFFFFF'],63), X('sporting-cristal','Sporting Cristal','SCR','PER','Lima',['#7CC0EA','#FFFFFF'],69),
 X('cusco','Cusco FC','CUS','PER','Cusco',null,62), X('cienciano','Cienciano','CIE','PER','Cusco',['#D50A1E','#FFFFFF'],64),
 X('wanderers','Montevideo Wanderers','MWA','URU','Montevideo',['#0A0A0A','#FFFFFF'],64), X('maldonado','Deportivo Maldonado','MAL','URU','Maldonado',['#D50A1E','#00843D'],62),
 X('racing-uy','Racing (Uruguay)','RAC','URU','Montevideo',['#00843D','#FFFFFF'],62), X('nacional-uy','Nacional (Uruguay)','NAC','URU','Montevideo',['#FFFFFF','#1B3A8C'],73), X('albion','Albion','ALB','URU','Montevideo',null,60),
 X('puerto-cabello','Academia Puerto Cabello','APC','VEN','Puerto Cabello',null,61), X('portuguesa-ve','Portuguesa (Venezuela)','POR','VEN','Acarigua',null,60),
 X('u-central-ve','Universidad Central','UCV','VEN','Caracas',null,60), X('est-merida','Estudiantes de Mérida','EME','VEN','Mérida',null,60),
 X('bolivar-bo','Bolívar','BOL','BOL','La Paz',['#7CC0EA','#FFFFFF'],68), X('always-ready','Always Ready','ALW','BOL','El Alto',['#D50A1E','#FFFFFF'],66),
 X('colo-colo','Colo-Colo','COL','CHI','Santiago',['#FFFFFF','#0A0A0A'],72), X('u-chile','Universidad de Chile','UCH','CHI','Santiago',['#1B3A8C','#D50A1E'],72),
 X('coquimbo','Coquimbo Unido','COQ','CHI','Coquimbo',['#F6C500','#0A0A0A'],68),
 X('junior','Junior','JUN','COL','Barranquilla',['#D50A1E','#FFFFFF'],72), X('atl-nacional','Atlético Nacional','NAC','COL','Medellín',['#00843D','#FFFFFF'],74),
 X('idv','Independiente del Valle','IDV','ECU','Sangolquí',['#0A0A0A','#1B3A8C'],75), X('macara','Macará','MAC','ECU','Ambato',['#7CC0EA','#FFFFFF'],66),
 X('u-catolica-ec','Universidad Católica (Ecuador)','UCE','ECU','Quito',['#1B3A8C','#FFFFFF'],67),
 X('olimpia','Olimpia','OLI','PAR','Asunción',['#FFFFFF','#0A0A0A'],72), X('nacional-py','Nacional (Paraguay)','NAP','PAR','Asunción',['#FFFFFF','#1B3A8C'],67),
 X('libertad','Libertad','LIB','PAR','Asunción',['#0A0A0A','#FFFFFF'],71), X('recoleta','Recoleta','REC','PAR','Asunción',null,62),
 X('alianza-lima','Alianza Lima','ALI','PER','Lima',['#1B2A6B','#FFFFFF'],70), X('melgar','Melgar','MEL','PER','Arequipa',['#D50A1E','#0A0A0A'],66),
 X('universitario','Universitario','UNI','PER','Lima',['#F3E9D2','#7A1E2B'],70), X('sport-huancayo','Sport Huancayo','SHU','PER','Huancayo',['#D50A1E','#FFFFFF'],63),
 X('penarol','Peñarol','PEÑ','URU','Montevideo',['#F6C500','#0A0A0A'],74), X('liverpool-uy','Liverpool (Uruguay)','LIV','URU','Montevideo',['#1B2A6B','#0A0A0A'],68),
 X('mvd-city','Montevideo City Torque','MCT','URU','Montevideo',['#7CC0EA','#FFFFFF'],65),
 X('metropolitanos','Metropolitanos','MET','VEN','Caracas',['#7B1E2B','#FFFFFF'],63), X('la-guaira','Deportivo La Guaira','DLG','VEN','Caracas',['#F28C00','#1B2A6B'],63),
 X('everton-ch','Everton (Chile)','EVE','CHI','Viña del Mar',['#1B3A8C','#F6C500'],67), X('la-serena','Deportes La Serena','DLS','CHI','La Serena',['#7B1E2B','#FFFFFF'],64),
 X('nublense','Ñublense','ÑUB','CHI','Chillán',['#D50A1E','#FFFFFF'],65), X('limache','Deportes Limache','LIM','CHI','Limache',null,64),
 X('nacional-potosi','Nacional Potosí','NPO','BOL','Potosí',['#D50A1E','#FFFFFF'],63), X('aurora','Aurora','AUR','BOL','Cochabamba',['#7CC0EA','#FFFFFF'],61),
 X('guabira','Guabirá','GBI','BOL','Montero',['#D50A1E','#FFFFFF'],61), X('oriente','Oriente Petrolero','ORI','BOL','Santa Cruz de la Sierra',['#00843D','#FFFFFF'],62),
 X('medellin','Independiente Medellín','DIM','COL','Medellín',['#D50A1E','#1B3A8C'],70), X('once-caldas','Once Caldas','ONC','COL','Manizales',['#FFFFFF','#0A0A0A'],68),
 X('dep-cali','Deportivo Cali','CAL','COL','Cali',['#00843D','#FFFFFF'],68), X('bucaramanga','Atlético Bucaramanga','BUC','COL','Bucaramanga',['#F6C500','#00843D'],68),
 X('ameliano','Sportivo Ameliano','AME','PAR','Asunción',null,62),
 X('carabobo','Carabobo','CAR','VEN','Valencia',['#7B1E2B','#FFFFFF'],63), X('tachira','Deportivo Táchira','TAC','VEN','San Cristóbal',['#F6C500','#0A0A0A'],64)
];
const PAISES = { ARG:'Argentina', BRA:'Brasil', BOL:'Bolivia', CHI:'Chile', COL:'Colombia', ECU:'Ecuador', PAR:'Paraguay', PER:'Perú', URU:'Uruguay', VEN:'Venezuela', CON:'Campeones 2026' };
/* Clasificados a la Libertadores 2027 (completos, 17/12/2026). f: G = fase de grupos, F2 / F1 = fases previas. */
const K = (k,pais,t,f,club,nota) => ({ k, pais, t, f, club: club || null, nota: nota || '' });
const CUPOS_LIB = [
 K('CON1','CON','Campeón Libertadores 2026','G','palmeiras'), K('CON2','CON','Campeón Sudamericana 2026','G','boca'),
 K('ARG1','ARG','Argentina 1 · campeón del Apertura','G','belgrano'), K('ARG2','ARG','Argentina 2 · campeón del Clausura','G','river'),
 K('ARG3','ARG','Argentina 3 · Copa Argentina','G','platense','Lugar liberado por Boca, campeón de la Copa.'), K('ARG4','ARG','Argentina 4 · Tabla Anual','G','central'),
 K('ARG5','ARG','Argentina 5 · Tabla Anual','G','argentinos'), K('ARG6','ARG','Argentina 6 · Tabla Anual','F2','ind-rivadavia'),
 K('BRA1','BRA','Brasil 1 · campeón','G','flamengo'), K('BRA2','BRA','Brasil 2','G','cruzeiro'), K('BRA3','BRA','Brasil 3','G','fluminense'),
 K('BRA4','BRA','Brasil 4','G','bahia'), K('BRA5','BRA','Brasil 5 · Copa de Brasil','G','gremio'),
 K('BRA6','BRA','Brasil 6','F2','athletico-pr'), K('BRA7','BRA','Brasil 7','F2','santos'),
 K('BOL1','BOL','Bolivia 1','G','always-ready'), K('BOL2','BOL','Bolivia 2','G','bolivar-bo'), K('BOL3','BOL','Bolivia 3','F2','the-strongest'), K('BOL4','BOL','Bolivia 4','F1','real-potosi'),
 K('CHI1','CHI','Chile 1','G','colo-colo'), K('CHI2','CHI','Chile 2','G','u-chile'), K('CHI3','CHI','Chile 3 · Copa de la Liga','F2','coquimbo'), K('CHI4','CHI','Chile 4 · Serie Pre-Libertadores','F2','everton-ch'),
 K('COL1','COL','Colombia 1','G','junior'), K('COL2','COL','Colombia 2 · campeón del Finalización','G','santa-fe'), K('COL3','COL','Colombia 3 · reclasificación','F2','atl-nacional'), K('COL4','COL','Colombia 4 · reclasificación','F2','america-cali'),
 K('ECU1','ECU','Ecuador 1','G','idv'), K('ECU2','ECU','Ecuador 2','G','macara'), K('ECU3','ECU','Ecuador 3','F2','aucas'), K('ECU4','ECU','Ecuador 4 · Copa Ecuador','F1','u-catolica-ec'),
 K('PAR1','PAR','Paraguay 1','G','olimpia'), K('PAR2','PAR','Paraguay 2','G','nacional-py'), K('PAR3','PAR','Paraguay 3','F2','libertad'), K('PAR4','PAR','Paraguay 4 · Copa Paraguay','F1','recoleta'),
 K('PER1','PER','Perú 1','G','alianza-lima'), K('PER2','PER','Perú 2','G','universitario'), K('PER3','PER','Perú 3','F2','sport-huancayo'), K('PER4','PER','Perú 4','F1','melgar'),
 K('URU1','URU','Uruguay 1','G','penarol'), K('URU2','URU','Uruguay 2','G','liverpool-uy'), K('URU3','URU','Uruguay 3','F2','mvd-city'), K('URU4','URU','Uruguay 4 · Copa Uruguay','F1','nacional-uy'),
 K('VEN1','VEN','Venezuela 1','G','carabobo'), K('VEN2','VEN','Venezuela 2','G','metropolitanos'), K('VEN3','VEN','Venezuela 3','F2','tachira'), K('VEN4','VEN','Venezuela 4','F1','la-guaira')
];
const CANDIDATOS_LIB = {}, CANDIDATOS_SUD = {};   // ya no quedan lugares por definir
/* Clasificados a la Sudamericana 2027 (completos, 17/12/2026). Argentina y Brasil entran a grupos; el resto, a la Primera fase (cruces entre clubes del mismo país) */
const CUPOS_SUD = [
 K('ARG1','ARG','Argentina 1','G','gimnasia-lp'), K('ARG2','ARG','Argentina 2','G','velez'), K('ARG3','ARG','Argentina 3','G','instituto'),
 K('ARG4','ARG','Argentina 4','G','lanus'), K('ARG5','ARG','Argentina 5','G','estudiantes'), K('ARG6','ARG','Argentina 6','G','barracas'),
 K('BRA1','BRA','Brasil 1','G','bragantino'), K('BRA2','BRA','Brasil 2','G','vasco'), K('BRA3','BRA','Brasil 3','G','atl-mineiro'), K('BRA4','BRA','Brasil 4','G','sao-paulo'), K('BRA5','BRA','Brasil 5','G','corinthians'), K('BRA6','BRA','Brasil 6','G','coritiba'),
 K('BOL1','BOL','Bolivia','P','nacional-potosi'), K('BOL2','BOL','Bolivia','P','aurora'), K('BOL3','BOL','Bolivia','P','guabira'), K('BOL4','BOL','Bolivia','P','oriente'),
 K('CHI1','CHI','Chile','P','u-catolica-ch'), K('CHI2','CHI','Chile','P','la-serena'), K('CHI3','CHI','Chile','P','nublense'), K('CHI4','CHI','Chile','P','limache'),
 K('COL1','COL','Colombia','P','medellin'), K('COL2','COL','Colombia','P','once-caldas'), K('COL3','COL','Colombia','P','dep-cali'), K('COL4','COL','Colombia','P','bucaramanga'),
 K('ECU1','ECU','Ecuador','P','ldu'), K('ECU2','ECU','Ecuador','P','barcelona-sc'), K('ECU3','ECU','Ecuador','P','libertad-ec'), K('ECU4','ECU','Ecuador','P','guayaquil-city'),
 K('PAR1','PAR','Paraguay','P','guarani'), K('PAR2','PAR','Paraguay','P','cerro-porteno'), K('PAR3','PAR','Paraguay','P','ameliano'), K('PAR4','PAR','Paraguay','P','trinidense'),
 K('PER1','PER','Perú 1','P','garcilaso'), K('PER2','PER','Perú 2','P','sporting-cristal'), K('PER3','PER','Perú 3','P','cusco'), K('PER4','PER','Perú 4','P','cienciano'),
 K('URU1','URU','Uruguay','P','racing-uy'), K('URU2','URU','Uruguay','P','maldonado'), K('URU3','URU','Uruguay','P','wanderers'), K('URU4','URU','Uruguay','P','albion'),
 K('VEN1','VEN','Venezuela 1','P','puerto-cabello'), K('VEN2','VEN','Venezuela 2','P','portuguesa-ve'), K('VEN3','VEN','Venezuela 3','P','u-central-ve'), K('VEN4','VEN','Venezuela 4','P','est-merida')
];
const LPF_2026 = LPF.filter(t => !t.ph && t.id !== 'godoy-cruz' && t.id !== 'madryn').map(t => t.id).concat(['aldosivi','estudiantes-rc']);
const COPAS = {
  CA: { id:'CA', nombre:'Copa Argentina', corto:'Copa Arg.', edicion:2027,
    formato:'64 equipos de todas las categorías: los 30 de la Liga Profesional 2026, 15 de la Primera Nacional (los 7 primeros de cada zona y el mejor 8.º), 10 del Federal A (los 5 primeros de cada zona de la Fase Campeonato), 5 de la Primera B y 4 de la Primera C. Eliminación directa desde 32avos hasta la final. Como en las ediciones anteriores, partido único en cancha neutral y, si empatan, penales.',
    premio:'El campeón clasifica a la Copa Libertadores 2028.',
    sorteo:'Se sorteó el 22 de diciembre de 2026 en el predio Lionel Messi (Ezeiza). Las fechas, los horarios y las sedes todavía no están confirmados.',
    rondas:[['1','32avos'],['2','16avos'],['3','Octavos'],['4','Cuartos'],['5','Semifinales'],['6','Final']],
    cats:[
      { t:'Liga Profesional 2026', ids: LPF_2026 },
      { t:'Primera Nacional', ids:['godoy-cruz','tristan-suarez','madryn','colon','atlanta','almirante','bolivar','colegiales','maipu','moron','midland','ferro','gimnasia-j','gimnasia-tiro','temperley'] },
      { t:'Federal A', ids:['san-martin-f','cipolletti','olimpo','gim-chivilcoy','sol-america','def-ramallo','douglas','alvarado','atenas','kimberley'] },
      { t:'Primera B Metropolitana', ids:['excursionistas','arsenal','italiano','talleres-re','camioneros'] },
      { t:'Primera C', ids:['lujan','berazategui','canuelas','sacachispas'] }
    ],
    extras: COPA_EXTRAS },
  LIB: { id:'LIB', nombre:'Copa Libertadores', corto:'Libertadores', edicion:2027, tipo:'conmebol',
    formato:'47 equipos de 10 países. Fase 1 (6 equipos), Fase 2 (16) y Fase 3 (8): cruces de ida y vuelta; los 4 ganadores de la Fase 3 se suman a los 28 clasificados directos. Fase de grupos: 8 grupos de 4, ida y vuelta (6 fechas); los 2 primeros pasan a octavos y el 3.º va a la Copa Sudamericana. Octavos, cuartos y semifinales a ida y vuelta (si empatan en el global, penales). Final a partido único.',
    premio:'El campeón juega la Recopa Sudamericana, la Copa Intercontinental y la Libertadores 2028.',
    fechas:{ F1:['2027-02-02','2027-02-09'], F2:['2027-02-16','2027-02-23'], F3:['2027-03-02','2027-03-09'], G:['2027-04-06','2027-04-13','2027-04-27','2027-05-04','2027-05-18','2027-05-25'],
      O:['2027-08-10','2027-08-17'], Q:['2027-09-07','2027-09-14'], S:['2027-10-12','2027-10-19'], F:['2027-11-27'] },
    sorteos:'Sorteo de la fase de grupos: 17 de marzo de 2027. Sorteo de octavos: 2 de junio de 2027. Final: 27 de noviembre de 2027.',
    cupos: CUPOS_LIB, candidatos: CANDIDATOS_LIB, paises: PAISES, extras: EXTRANJEROS,
    previas:[['F1',3,'Fase 1 · 6 equipos'],['F2',8,'Fase 2 · 16 equipos'],['F3',4,'Fase 3 · 8 equipos']], conPlayoffs:false, finalSede:'' },
  AFA: { id:'AFA', nombre:'Supercopas y Recopas', corto:'Supercopas', edicion:2027,
    /* tipo: final = partido único; serie = ida y vuelta; tri = triangular. 'W:TC' = ganador del Trofeo de Campeones */
    items:[
      { id:'TC', t:'Trofeo de Campeones 2026', tipo:'final', h:'belgrano', a:'river', d:'2026-12-19', s:'Estadio Mario Alberto Kempes', ci:'Córdoba', neutral:true,
        desc:'El campeón del Apertura (Belgrano) contra el del Clausura (River). River ganó 4 a 0 y juega las dos Supercopas de 2027.' },
      { id:'RC', t:'Recopa de Campeones 2027', tipo:'tri', eq:['estudiantes','central','boca'], d:null, neutral:true,
        desc:'Torneo nuevo de la AFA: un triangular entre el campeón de la Copa Argentina (Boca), el de la Supercopa Argentina (Estudiantes) y el de la Supercopa Internacional (Rosario Central). Estaba prevista para el 10, 13 y 16 de enero en La Plata y se postergó: podría jugarse en la fecha FIFA de marzo o a mitad de año. Fecha y sede a confirmar.',
        regla:'No hay empates: si terminan iguales, penales. Ganar en los 90 minutos da 3 puntos, ganar por penales 2, perder por penales 1 y perder en los 90, 0. Desempate: diferencia de gol, goles a favor, menos goles en contra y fair play.' },
      { id:'RS', t:'Recopa Sudamericana 2027', tipo:'serie', h:'boca', a:'palmeiras', d:['2027-02-18','2027-02-25'], hora:'21:30', sI:'La Bombonera', sV:'Allianz Parque',
        desc:'El campeón de la Sudamericana (Boca) contra el de la Libertadores (Palmeiras). Ida en La Bombonera y vuelta en San Pablo: el campeón de la Libertadores define de local.' },
      { id:'SA', t:'Supercopa Argentina 2027', tipo:'final', h:'W:TC', hl:'Ganador del Trofeo de Campeones', a:'boca', d:null, neutral:true,
        desc:'River, ganador del Trofeo de Campeones, contra Boca, campeón de la Copa Argentina 2026. Partido único; fecha y sede a confirmar.' },
      { id:'SI', t:'Supercopa Internacional 2027', tipo:'final', h:'boca', a:'W:TC', al:'Ganador del Trofeo de Campeones', d:null, neutral:true,
        desc:'Boca, Campeón de Liga 2026 (1.º de la Tabla Anual), contra River, ganador del Trofeo de Campeones. Partido único; si empatan, alargue y penales. Fecha y sede a confirmar.' }
    ] },
  SUD: { id:'SUD', nombre:'Copa Sudamericana', corto:'Sudamericana', edicion:2027, tipo:'conmebol',
    formato:'Primera fase: 32 equipos de 8 países (todos menos Argentina y Brasil) en 16 cruces de ida y vuelta entre clubes del mismo país; desde 2027 vuelve a ser ida y vuelta. Fase de grupos: los 16 ganadores, los 12 de Argentina y Brasil y los 4 perdedores de la Fase 3 de la Libertadores, en 8 grupos de 4. El 1.º de cada grupo va directo a octavos; el 2.º juega los playoffs contra uno de los 8 terceros de la Libertadores. Octavos, cuartos y semifinales a ida y vuelta; final única.',
    premio:'El campeón va a la fase de grupos de la Libertadores 2028 y juega la Recopa Sudamericana.',
    fechas:{ P:['2027-02-23','2027-03-02'], G:['2027-04-06','2027-04-13','2027-04-27','2027-05-04','2027-05-18','2027-05-25'], PO:['2027-07-20','2027-07-27'],
      O:['2027-08-10','2027-08-17'], Q:['2027-09-07','2027-09-14'], S:['2027-10-12','2027-10-19'], F:['2027-11-20'] },
    sorteos:'Primera fase: del 23 de febrero al 4 de marzo de 2027. Sorteo de grupos: 17 de marzo. Playoffs: 20 de julio. Sorteo de octavos: 2 de junio. Final: 20 de noviembre de 2027 en el Estadio Ramón Tahuichi Aguilera (Santa Cruz de la Sierra, Bolivia).',
    cupos: CUPOS_SUD, candidatos: CANDIDATOS_SUD, paises: PAISES, extras: [],
    previas:[['P',16,'Primera fase · 32 equipos']], conPlayoffs:true, finalSede:'Estadio Ramón Tahuichi Aguilera, Santa Cruz de la Sierra' }
};

window.TABLON_DATA = {
  temporada: 2027,
  copas: COPAS,
  comps: {
    LPF: { id:'LPF', nombre:'Liga Profesional', corto:'Primera', zonas:{ U: LPF }, inicio:'2027-01-24',
      formato:'30 equipos en una sola tabla: desde 2027 no hay más zonas. Son 30 fechas: cada equipo juega una vez contra los otros 29 y dos veces contra su clásico o pareja (una de local y otra de visitante). Apertura: fechas 1 a 15 (del 24 de enero al 9 de mayo). Clausura: fechas 16 a 30 (del 4 de julio al 7 de noviembre). Los 16 mejores de cada torneo juegan octavos, cuartos, semifinales y final a partido único. El 1.º de la Tabla Anual es Campeón de Liga. Dos descensos: uno por promedios y otro por Tabla Anual.',
      clasicos: CLASICOS_LPF, fechaClasicos: 23 },
    PN: { id:'PN', nombre:'Primera Nacional', corto:'Nacional', zonas:{ A: PN_A, B: PN_B }, inicio:'2027-02-07',
      formato:'36 equipos en dos zonas de 18, ida y vuelta (34 fechas) más 2 fechas interzonales. Los ganadores de cada zona juegan la final por el 1.er ascenso. Del 2.º al 8.º de cada zona, más el perdedor de la final, juegan el Reducido por el 2.º ascenso. Descienden los 2 últimos de cada zona. Novedad 2027 (AFA): los antepenúltimos juegan una Promoción, contra un equipo de la Primera B o del Federal A según su afiliación.',
      interzonales:[7,26] },
    FA: { id:'FA', nombre:'Federal A', corto:'Federal A', zonas: FED, inicio:'2027-03-21',
      formato:'Tercera categoría del interior (Consejo Federal), 36 equipos. Lo más probable, todavía sin confirmar: 4 zonas regionales de 9, desde mediados o fines de marzo, y después las etapas Campeonato y Reválida. Dos ascensos directos a la Primera Nacional y, desde 2027, una Promoción contra un equipo de esa categoría. Cuatro descensos al nuevo Torneo Argentino del Interior.' }
  },
  notaProvisoria: 'Fixture oficial de la Liga Profesional y de la Primera Nacional cargado (sorteo del 22 de diciembre de 2026). Todavía falta que la AFA y la Liga publiquen los días y horarios de cada partido. En la Nacional, las fechas después de la primera son estimadas. En el Federal A están los 36 equipos, pero las zonas y el fixture son provisorios.'
};
})();
