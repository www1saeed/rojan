import dresden from './dresden.webp';
import papyrus from './papyrus.webp';
import bull from './bull.webp';
import susong from './susong.webp';
import leo from './leo.webp';
import majles from './majles.webp';
import malikshah from './malikshah.webp';
import haftsin from './haftsin.webp';
import persepolis from './persepolis.webp';
import tusi from './tusi.webp';

interface Image {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** Who made it, who has it, and the licence. */
  readonly credit: string;
  readonly url: string;
}
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

/** Only pictures that are in the public domain or were released under CC0. */
export const IMAGES = {
  haftsin: {
    src: haftsin,
    width: 900,
    height: 600,
    credit: 'Babak Habibi, public domain',
    url: `${COMMONS}HaftSin-Iran.jpg`,
  },
  persepolis: {
    src: persepolis,
    width: 900,
    height: 728,
    credit: 'Luigi Pesce, 1840s–60s, The Metropolitan Museum of Art, CC0',
    url: `${COMMONS}(16)_-Apadana_Hall_Eastern_Stairway,_Persepolis,_Fars-_MET_DP203044.jpg`,
  },
  malikshah: {
    src: malikshah,
    width: 900,
    height: 451,
    credit: 'Jami al-tawarikh, Tabriz, 1317, Topkapı Palace Library (Hazine 1654), public domain',
    url: `${COMMONS}Seljuk_Sultan_Malik_Shah_at_his_court_J%C4%81mi%CA%BF_al-Taw%C4%81rikh,_Tabriz,_1317._Topkap%C4%B1_Saray%C4%B1_Library_(Hazine_1654).jpg`,
  },
  tusi: {
    src: tusi,
    width: 331,
    height: 550,
    credit: 'Unknown artist, 1562, public domain',
    url: `${COMMONS}Nasir_al-Din_al-Tusi_at_observatory.jpg`,
  },
  majles: {
    src: majles,
    width: 900,
    height: 661,
    credit: 'World Digital Library, 1906, public domain',
    url: `${COMMONS}Representatives_of_the_First_Iranian_Parliament_WDL11288.png`,
  },
  leo: {
    src: leo,
    width: 480,
    height: 822,
    credit: 'Abd al-Hasan al-Isfahani, Kitab al-Bulhan, Bodleian Libraries, public domain',
    url: `${COMMONS}Kitab_al-Bulhan,_Leo.jpg`,
  },
  susong: {
    src: susong,
    width: 480,
    height: 722,
    credit: 'Su Song, 11th century, public domain',
    url: `${COMMONS}Clock_Tower_from_Su_Song%27s_Book_desmear.JPG`,
  },
  bull: {
    src: bull,
    width: 600,
    height: 516,
    credit: 'Gregory XIII, 1582, public domain',
    url: `${COMMONS}Inter_gravissimas.jpg`,
  },
  papyrus: {
    src: papyrus,
    width: 900,
    height: 622,
    credit: 'PERF 558, Austrian National Library, 643, public domain',
    url: `${COMMONS}PERF_558,_recto.jpg`,
  },
  dresden: {
    src: dresden,
    width: 400,
    height: 859,
    credit: 'Dresden Codex, facsimile of 1880, public domain',
    url: `${COMMONS}Dresden_Codex_p09.jpg`,
  },
} as const satisfies Record<string, Image>;
export type ImageId = keyof typeof IMAGES;
