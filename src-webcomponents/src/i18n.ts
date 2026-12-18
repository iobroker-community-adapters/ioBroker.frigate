/**
 * The words the element shows, in the languages of ioBroker.
 *
 * Most of them are words of the devices widgets (`src-devices/src/i18n/`): the build picks those a component needs
 * (`DEVICES_WORDS` in `constants.ts`) into `__FRIGATE_WORDS__`, see `vite.config.ts`. Only the words the devices
 * widgets do not have live here.
 */

/** The words of the devices widgets this component shows, by language - picked by the build */
declare const __FRIGATE_WORDS__: Record<string, Record<string, string>>;

/** Once: the build writes the words in place of every mention */
const DEVICES_WORDS = __FRIGATE_WORDS__;

const EN = {
    notCamera: 'Not a camera of Frigate',
    enlarge: 'Enlarge',
    noEvents: 'No events yet',
    noHistory: 'No event history',
    newer: 'Newer event',
    older: 'Older event',
    inProgress: 'In progress',
    events: 'Events',
    live: 'Live',
    openHistory: 'Show the camera and its events',
};

export type OwnWordKey = keyof typeof EN;

const WORDS: Record<string, Record<OwnWordKey, string>> = {
    en: EN,
    de: {
        notCamera: 'Keine Kamera von Frigate',
        enlarge: 'Vergrößern',
        noEvents: 'Noch keine Ereignisse',
        noHistory: 'Kein Ereignisverlauf',
        newer: 'Neueres Ereignis',
        older: 'Älteres Ereignis',
        inProgress: 'Läuft',
        events: 'Ereignisse',
        live: 'Live',
        openHistory: 'Kamera und Ereignisse anzeigen',
    },
    ru: {
        notCamera: 'Это не камера Frigate',
        enlarge: 'Увеличить',
        noEvents: 'Событий пока нет',
        noHistory: 'Нет истории событий',
        newer: 'Более новое событие',
        older: 'Более старое событие',
        inProgress: 'Идёт',
        events: 'События',
        live: 'Прямой эфир',
        openHistory: 'Показать камеру и её события',
    },
    pt: {
        notCamera: 'Não é uma câmera do Frigate',
        enlarge: 'Ampliar',
        noEvents: 'Ainda sem eventos',
        noHistory: 'Sem histórico de eventos',
        newer: 'Evento mais recente',
        older: 'Evento mais antigo',
        inProgress: 'Em curso',
        events: 'Eventos',
        live: 'Ao vivo',
        openHistory: 'Mostrar a câmera e os seus eventos',
    },
    nl: {
        notCamera: 'Geen camera van Frigate',
        enlarge: 'Vergroten',
        noEvents: 'Nog geen gebeurtenissen',
        noHistory: 'Geen gebeurtenisgeschiedenis',
        newer: 'Nieuwere gebeurtenis',
        older: 'Oudere gebeurtenis',
        inProgress: 'Bezig',
        events: 'Gebeurtenissen',
        live: 'Live',
        openHistory: 'De camera en de gebeurtenissen tonen',
    },
    fr: {
        notCamera: "Ce n'est pas une caméra de Frigate",
        enlarge: 'Agrandir',
        noEvents: "Aucun événement pour l'instant",
        noHistory: "Pas d'historique des événements",
        newer: 'Événement plus récent',
        older: 'Événement plus ancien',
        inProgress: 'En cours',
        events: 'Événements',
        live: 'En direct',
        openHistory: 'Afficher la caméra et ses événements',
    },
    it: {
        notCamera: 'Non è una telecamera di Frigate',
        enlarge: 'Ingrandisci',
        noEvents: 'Ancora nessun evento',
        noHistory: 'Nessuna cronologia eventi',
        newer: 'Evento più recente',
        older: 'Evento più vecchio',
        inProgress: 'In corso',
        events: 'Eventi',
        live: 'Dal vivo',
        openHistory: 'Mostra la telecamera e i suoi eventi',
    },
    es: {
        notCamera: 'No es una cámara de Frigate',
        enlarge: 'Ampliar',
        noEvents: 'Aún no hay eventos',
        noHistory: 'Sin historial de eventos',
        newer: 'Evento más reciente',
        older: 'Evento más antiguo',
        inProgress: 'En curso',
        events: 'Eventos',
        live: 'En directo',
        openHistory: 'Mostrar la cámara y sus eventos',
    },
    pl: {
        notCamera: 'To nie jest kamera Frigate',
        enlarge: 'Powiększ',
        noEvents: 'Brak zdarzeń',
        noHistory: 'Brak historii zdarzeń',
        newer: 'Nowsze zdarzenie',
        older: 'Starsze zdarzenie',
        inProgress: 'W toku',
        events: 'Zdarzenia',
        live: 'Na żywo',
        openHistory: 'Pokaż kamerę i jej zdarzenia',
    },
    uk: {
        notCamera: 'Це не камера Frigate',
        enlarge: 'Збільшити',
        noEvents: 'Подій ще немає',
        noHistory: 'Немає історії подій',
        newer: 'Новіша подія',
        older: 'Старіша подія',
        inProgress: 'Триває',
        events: 'Події',
        live: 'Наживо',
        openHistory: 'Показати камеру та її події',
    },
    'zh-cn': {
        notCamera: '不是 Frigate 的摄像机',
        enlarge: '放大',
        noEvents: '暂无事件',
        noHistory: '没有事件历史记录',
        newer: '较新的事件',
        older: '较早的事件',
        inProgress: '进行中',
        events: '事件',
        live: '实时',
        openHistory: '显示摄像机及其事件',
    },
};

/**
 * A word in the language of the system, English if there is none in it: one of this file, or one of the devices
 * widgets that the build picked for this component (`frigate_...`)
 *
 * @param lang the language of the ioBroker system
 * @param key the word
 */
export function getWord(lang: string, key: OwnWordKey | `frigate_${string}`): string {
    if (key in EN) {
        return WORDS[lang]?.[key as OwnWordKey] || EN[key as OwnWordKey];
    }
    return DEVICES_WORDS[lang]?.[key] || DEVICES_WORDS.en?.[key] || key;
}

export type Word = (key: OwnWordKey | `frigate_${string}`) => string;
