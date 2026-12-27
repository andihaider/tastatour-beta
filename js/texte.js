// Liedtexte zum Mitsingen, Silbe für Silbe. Nur gemeinfreie oder eigene Texte.
// Jeder Takt braucht so viele Einträge wie Töne in der Melodie: „-“ am Ende heißt, das Wort geht weiter, „_“ heißt, die Silbe klingt weiter, „~“ ist ein Leerzeichen
const bells = 'Jin- gle bells, | jin- gle bells, | jin- gle all the | way. | Oh, what fun it |', ode = 'Freu- de, schö- ner | Göt- ter- fun- ken, | Toch- ter aus E- | ly- si- um, | wir be- tre- ten | feu- er- trun- ken, | Himm- li- sche, dein | Hei- lig- tum.', saints = 'Oh, when the | saints | go mar- ching | in, | oh, when the | saints go | mar- ching | in, | oh Lord, I | want to | be in that | num- ber, | when the | saints go | mar- ching | in.', bridge = 'Lon- don Bridge is | fal- ling down, | fal- ling down, | fal- ling down. | Lon- don Bridge is | fal- ling down, | my fair | la- dy.', baum = 'Tan- nen- baum, o | Tan- nen- baum, wie | treu sind dei- ne |';
export const TEXTE = {
  schnecke: 'E- mil | kriecht | durch das | Gras, | krie- chen | macht ihm | gro- ßen | Spaß.',
  frosch: 'Quak, quak, ruft der | di- cke | Frosch auf sei- nem | Stein, | und die an- dern | Frö- sche | stim- men al- le | ein.',
  schlitten: 'Hui, wir sau- sen | fröh- lich | durch den wei- ßen | Schnee, | mit dem ro- ten | Schlit- ten | bis zum klei- nen | See.',
  pinguin: 'Links und rechts, | hin und her, | wat- scheln fällt | gar nicht schwer. | Auf dem Bauch | rutscht er dann, | bis er nicht mehr | kann.',
  zirkus: 'Trab, trab, klei- nes | Zir- kus- pferd, | dreh dich ein- mal | um, | al- le Leu- te | klat- schen laut | und die Pau- ke: | Bumm!',
  laterne: 'Klei- nes | Licht in der | dunk- len | Nacht, | leuch- te | mir auf dem | Weg, gib auf mich | acht.',
  bus: 'Al- le Kin- der | stei- gen ein, | je- der kriegt ein | Plätz- chen, | ne- ben mir, da | sitzt ganz klein | un- ser wei- ßes | Kätz- chen.',
  mary: 'Ma- ry had a | lit- tle lamb, | lit- tle lamb, | lit- tle lamb. | Ma- ry had a | lit- tle lamb, its | fleece was white as | snow.',
  haenschen: 'Häns- chen klein | ging al- lein | in die wei- te | Welt hin- ein. | Stock und Hut | steht ihm gut, | ist gar wohl- ge- | mut. | A- ber Mut- ter | wei- net sehr, | hat ja nun kein | Häns- chen mehr. | Da be- sinnt | sich das Kind, | kehrt nach Haus ge- | schwind.',
  jingle1: `${bells} is to ride~in~a | one- horse o- pen | sleigh, hey! | ${bells} is to ride~in~a | one- horse o- pen | sleigh.`,
  jingle: `${bells} is to ride in a | one- horse o- pen | sleigh, hey! | ${bells} is to ride in a | one- horse o- pen | sleigh.`,
  entchen: 'Al- le mei- ne | Ent- chen | schwim- men auf dem | See, | schwim- men auf dem | See, | Köpf- chen in das | Was- ser, | Schwänz- chen in die | Höh.',
  summ: 'Summ, summ, summ! | Bien- chen, summ he- rum! | Ei, wir tun dir nichts zu- lei- de, | flieg nur aus in Wald und Hei- de! | Summ, summ, summ! | Bien- chen, summ he- rum!',
  weihnachtsmann: 'Mor- gen kommt der | Weih- nachts- mann, | kommt mit sei- nen | Ga- _ ben. | Kin- der, Va- ter | und Ma- ma, | auch so- gar der | Groß- pa- pa, | al- le, al- le | sind wir da, | war- ten dein mit | Schmer- _ zen.',
  kuckuck: 'Ku- ckuck, | Ku- ckuck | ruft’s aus dem | Wald. | Las- set uns | sin- gen, | tan- zen und | sprin- gen. | Früh- ling, | Früh- ling | wird es nun | bald.',
  london: bridge, london2: bridge, saints1: saints, saints,
  rhody: 'Go tell Aunt | Rho- dy, | go tell Aunt | Rho- _ dy, | go tell Aunt | Rho- dy~the | old gray goose is | dead.',
  ode1: ode, odelinks: ode, odepunkt: ode, ode: ode + ' | Dei- ne Zau- ber | bin- den _ wie- der, | was die _ Mo- de | streng ge- teilt, | al- le Men- schen | wer- den Brü- der, | wo dein sanf- ter | Flü- gel weilt.',
  jakob: 'Bru- der Ja- kob, | Bru- der Ja- kob, | schläfst du noch? | Schläfst du noch? | Hörst du nicht die Glo- cken? | Hörst du nicht die Glo- cken? | Ding, dang, dong. | Ding, dang, dong.',
  hotcross: 'Hot cross | buns! | Hot cross | buns! | One a pen- ny, | two a pen- ny, | hot cross | buns!',
  mondlicht: 'Au clair de la | lu- ne, | mon a- mi Pier- | rot, | prê- te- moi ta | plu- me | pour é- crire un | mot.',
  susanna: 'I _ | come from A- la- | ba- ma with my | ban- jo on my | knee, I’m _ | go- in’ to Loui- | si- an- a, my | true love for to | see. | Oh! Su- | san- na, oh | don’t you cry for | me, for~I _ | come from A- la- | ba- ma with my | ban- jo on my | knee.',
  grace: 'A- | ma- zing _ | grace, how | sweet the | sound that | saved a _ | wretch like | me. | I | once was _ | lost, but | now am | found, was | blind, but _ | now I | see.',
  macdonald: 'Old Mac- Do- nald | had a farm, | E- I- E- I- | O. And | on that farm he | had a cow, | E- I- E- I- | O. With a | moo- moo here and a | moo- moo there. | Here a moo, there a moo, | eve- ry- where a moo- moo. | Old Mac- Do- nald | had a farm, | E- I- E- I- | O.',
  voegel: 'Al- le Vö- gel | sind schon _ da, | al- le Vö- gel | al- le. | Welch ein Sin- gen, | Mu- si- _ ziern, | Pfei- fen, Zwit- schern, | Ti- ri- _ liern! | Früh- ling will nun | ein- mar- _ schiern, | kommt mit Sang und | Schal- le.',
  kinderlein: 'Ihr | Kin- der- lein, | kom- met, o | kom- met doch | all, zur | Krip- pe her | kom- met in | Beth- le- hems | Stall, und | seht, was in | die- ser hoch- | hei- li- gen | Nacht der | Va- ter im | Him- mel für | Freu- de uns | macht.',
  schneefl: 'Schnee- _ | flöck- chen, Weiß- | röck- chen, wann _ | kommst du ge- | schneit? Du _ | wohnst in den | Wol- ken, dein _ | Weg ist so | weit.',
  munter: 'Lasst uns froh _ und _ | mun- ter sein | und uns recht _ von _ | Her- zen freun! | Lus- tig, lus- tig, | tra- la- la- la- la! | Bald ist Ni- ko- laus- _ | a- bend da, | bald ist Ni- ko- laus- _ | a- bend da!',
  gedanken: 'Die Ge- | dan- ken sind _ | frei, wer | kann sie er- | ra- ten, sie | flie- hen vor- _ | bei wie | nächt- li- che | Schat- ten. Kein | Mensch kann sie | wis- sen, kein | Jä- ger er- | schie- ßen. Es | blei- bet da- _ | bei: die Ge- | dan- _ ken sind | frei.',
  geburtstag: 'Hap- py | birth- day to | you, hap- py | birth- day to | you, hap- py | birth- day, dear | To- ni, hap- py | birth- day to | you.',
  stille: 'Stil- _ le | Nacht, | hei- li- ge | Nacht! | Al- les | schläft, | ein- sam | wacht | nur das | trau- te, hoch- | hei- li- ge | Paar. | Hol- der | Kna- be im | lo- cki- gen | Haar, | schlaf in | himm- li- scher | Ruh, | _ | schlaf _ in | himm- li- scher | Ruh.',
  tannenbaum: `O | ${baum} Blät- ter! O | ${baum} Blät- ter! Du | grünst nicht nur zur | Som- mer- zeit, nein | auch im Win- ter, | wenn es schneit. O | ${baum} Blät- ter!`,
  wewish: 'We | wish you a mer- ry | Christ- mas, we | wish you a mer- ry | Christ- mas, we | wish you a mer- ry | Christ- mas and a | hap- py new | year. Good | ti- dings we | bring to | you and your | kin, good | ti- dings for | Christ- mas and a | hap- py new | year.',
  yankee: 'Yan- kee Doo- dle | went to town, | ri- ding on a | po- ny, | stuck a fea- ther | in his cap and | called it ma- ca- | ro- ni. | Yan- kee Doo- dle, | keep it up, | Yan- kee Doo- dle | dan- dy, | mind the mu- sic | and the step and | with the girls be | han- dy.',
  augustin: 'O du lie- ber | Au- gus- tin, | Au- gus- tin, | Au- gus- tin, | o du lie- ber | Au- gus- tin, | alles ist | hin. | Geld ist weg, | Gut ist weg, | al- les weg, | Au- gustin, | o du lie- ber | Au- gus- tin, | alles ist | hin.',
  auld: 'Should | auld ac- quain- tance | be for- got, and | ne- ver brought to | mind? Should | auld ac- quain- tance | be for- got, and | auld _ lang _ | syne? For | auld _ lang _ | syne, my dear, for | auld _ lang _ | syne, we’ll | take a cup of | kind- ness yet for | auld _ lang _ | syne.',
  deckhalls: 'Deck the halls with | boughs of hol- ly, | fa- la- la- la- la, la- | la- la- la. | ’Tis the sea- son | to be jol- ly, | fa- la- la- la- la, la- | la- la- la. | Don we now our | gay ap- pa- rel, | fa- la- la, la- la- la, | la- la- la. | Troll the an- cient | Yule- tide ca- rol, | fa- la- la- la- la, la- | la- la- la.',
  alle: 'Al- le Jah- re | wie- der | kommt das _ Chris- tus- | kind | auf die Er- de | nie- der, _ | wo wir _ Men- schen | sind.',
  leise: 'Lei- se rie- selt der | Schnee, | still und starr ruht der | See, | weih- nacht- lich glän- zet der | Wald: | Freu- e dich, Christ- kind kommt | bald!',
  kling: 'Kling, Glöck- chen, | klin- ge- lin- ge- ling, | kling, Glöck- chen, | kling! | Lasst mich ein, ihr | Kin- der, | ist so kalt der | Win- ter, | öff- net mir die | Tü- ren, | lasst mich nicht er- | frie- ren. | Kling, Glöck- chen, | klin- ge- lin- ge- ling, | kling, Glöck- chen, | kling!',
  sternlein: 'Weißt du, | wie viel Stern- lein | ste- _ hen an dem | blau- _ en Him- mels- | zelt? Weißt du, | wie viel Wol- ken | ge- _ hen weit- hin | ü- _ ber al- le | Welt? Gott der | Herr _ hat sie ge- | zäh- _ let, dass ihm | auch _ nicht ei- nes | feh- _ let an der | gan- zen gro- ßen | Zahl, _ an der | gan- _ zen gro- ßen | Zahl.',
  muehle: 'Es | klap- pert die Müh- le am | rau- schen- den Bach, klipp | klapp! Bei | Tag und bei Nacht ist der | Mül- ler stets wach, klipp | klapp! Er _ | mah- let das Korn zu dem | kräf- ti- gen Brot, und | ha- ben wir die- ses, so | hat’s kei- ne Not. Klipp | klapp, klipp klapp, klipp | klapp!',
  joy: 'Joy to the | world! The | Lord is | come! Let | earth re- | ceive her | King! Let | ev- _ ’ry _ | heart _ _ pre- | pare _ Him _ | room, _ _ and | heav’n and na- ture _ | sing, and _ | heav’n and na- ture _ | sing, and _ | hea- ven, and | hea- ven and _ | na- ture | sing.',
  godrest: 'God | rest ye mer- ry, | gen- tle- men, let | no- thing you dis- | may, re- | mem- ber Christ our | Sa- viour was born | on Christ- mas _ | day, to | save us all from | Sa- tan’s power when | we were gone a- | stray. O _ | ti- dings of | com- fort and _ | joy, com- _ fort | and joy, O | ti- dings of _ | com- fort and _ | joy.',
  froehliche: 'O du | fröh- _ li- che, | o du | se- _ li- ge, | gna- den- | brin- gen- de | Weih- nachts- | zeit! | Welt _ ging ver- | lo- _ ren, | Christ _ ist ge- | bo- _ ren: | Freu- e, freu- e | dich, _ o _ | Chris- ten- | heit!',
  mond: 'Der | Mond ist auf- ge- | gan- gen, die | gold- nen Stern- lein | pran- gen am | Him- mel hell und | klar. Der | Wald steht schwarz und | schwei- get, und | aus den Wie- sen | stei- get der | wei- ße Ne- bel | wun- der- bar.',
  wiegenlied: 'Gu- ten | A- bend, gut’ | Nacht, mit _ | Ro- sen be- | dacht, _ mit _ | Näg- lein be- _ | steckt, schlupf _ | un- ter die _ | Deck. Mor- gen | früh, wenn Gott | will, wirst du | wie- der ge- | weckt, mor- gen | früh, wenn Gott | will, wirst du | wie- der ge- | weckt.',
  boot: 'Row, row, | row your boat | gent- ly down the | stream. | Mer- ri- ly, mer- ri- ly, | mer- ri- ly, mer- ri- ly, | life is but a | dream.',
  greensleeves: 'A- | las, my | love, you _ | do me | wrong _ to | cast me | off dis- cour- | teous- _ | ly, and | I have | loved _ you | so _ | long, de- light- | ing in your | com- pa- _ | ny. | _',
};
/** Text eines kompilierten Lieds: [{ t, s, bar, more }]. Passt die Zahl der Silben in einem Takt nicht, bleibt der Takt leer */
export function textOf(c, id) {
  const raw = TEXTE[String(id).replace('~', '')]; if (!raw) return null; const h = c.notes.some((n) => n.hand === 'r') ? 'r' : 'l', at = new Map(); for (const n of c.notes) if (n.hand === h && !n.tied) (at.get(n.bar) || at.set(n.bar, new Set()).get(n.bar)).add(n.t);
  const bars = [...at.keys()].sort((a, b) => a - b), l = raw.split('|').map((b) => b.trim().split(/\s+/)), out = [], bad = [];
  bars.forEach((b, i) => { const ts = [...at.get(b)].sort((x, y) => x - y), s = l[i]; if (!s || s.length !== ts.length) return void bad.push(b); s.forEach((x, k) => { if (x !== '_') out.push({ t: ts[k], s: x.replace(/-$/, '').replace(/~/g, ' '), bar: b, more: x.endsWith('-') }); }); });
  return Object.assign(out, { bad, rest: l.length - bars.length });
}
