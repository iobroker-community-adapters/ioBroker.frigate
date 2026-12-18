/**
 * The manifests of `<iob-frigate-snapshot>`, `<iob-frigate-live>` and `<iob-frigate-history>`. Read by the build
 * only (`vite.config.ts`), which writes each as `<name>.json` next to its module - a host reads that file for its
 * palette and its settings without loading the module.
 *
 * Most words come from the devices widgets: the name and the description from `common.deviceWidgets` in
 * `io-package.json`, the labels from `src-devices/src/i18n/`. The build reads them; only the words the devices
 * widgets do not have live here - and the name and the description of `<iob-frigate-history>`, which is no
 * devices widget.
 */
import type {
    WebComponentManifest,
    WebComponentSetting,
    WebComponentSettingsPanel,
    WebComponentText,
} from '@iobroker/web-components';

// with the extension: `vite.config.ts` imports this file, and Vite may load its config natively
import {
    DEFAULT_HEIGHT,
    DEFAULT_MAX_EVENTS,
    FULL_HEIGHT,
    getModuleFile,
    HEIGHTS,
    MAX_EVENTS,
    TAGS,
    type ComponentName,
    type HistoryPosition,
} from './constants.ts';

/** The words of the devices widgets, read by the build */
export interface ManifestTexts {
    /**
     * The devices widget of the component in `io-package.json`: its `label` and `description`. The same name, per
     * language, makes devices offer its own widget instead of this component. Null for a component without one
     */
    widget: { name: WebComponentText; description: WebComponentText } | null;
    /** A word of the devices widgets (`src-devices/src/i18n/`) in every language */
    devices: (key: string) => WebComponentText;
}

/** The name and the description of the components without a devices widget */
const OWN_TEXTS: Partial<Record<ComponentName, { name: WebComponentText; description: WebComponentText }>> = {
    'frigate-history': {
        name: {
            en: 'Frigate Camera with History',
            de: 'Frigate-Kamera mit Verlauf',
            ru: 'Камера Frigate с историей',
            pt: 'Câmera Frigate com histórico',
            nl: 'Frigate-camera met geschiedenis',
            fr: 'Caméra Frigate avec historique',
            it: 'Telecamera Frigate con cronologia',
            es: 'Cámara Frigate con historial',
            pl: 'Kamera Frigate z historią',
            uk: 'Камера Frigate з історією',
            'zh-cn': 'Frigate 摄像机与历史记录',
        },
        description: {
            en: 'Live picture of a Frigate camera with its last events; a click opens both big, where a click on an event plays its clip',
            de: 'Livebild einer Frigate-Kamera mit ihren letzten Ereignissen; ein Klick öffnet beides groß, dort spielt ein Klick auf ein Ereignis seinen Clip ab',
            ru: 'Живое изображение камеры Frigate с её последними событиями; щелчок открывает их в большом окне, где щелчок по событию воспроизводит его клип',
            pt: 'Imagem ao vivo de uma câmera Frigate com os seus últimos eventos; um clique abre tudo em grande, onde um clique num evento reproduz o seu clipe',
            nl: 'Livebeeld van een Frigate-camera met de laatste gebeurtenissen; een klik opent beide groot, waar een klik op een gebeurtenis de clip afspeelt',
            fr: "Image en direct d'une caméra Frigate avec ses derniers événements ; un clic ouvre le tout en grand, où un clic sur un événement lit son clip",
            it: 'Immagine dal vivo di una telecamera Frigate con i suoi ultimi eventi; un clic apre tutto in grande, dove un clic su un evento ne riproduce la clip',
            es: 'Imagen en vivo de una cámara Frigate con sus últimos eventos; un clic lo abre todo en grande, donde un clic en un evento reproduce su clip',
            pl: 'Obraz na żywo z kamery Frigate z jej ostatnimi zdarzeniami; kliknięcie otwiera wszystko w dużym oknie, gdzie kliknięcie zdarzenia odtwarza jego klip',
            uk: 'Живе зображення камери Frigate з її останніми подіями; клік відкриває все у великому вікні, де клік по події відтворює її кліп',
            'zh-cn': 'Frigate 摄像机的实时画面及其最近的事件；点击后放大显示两者，在其中点击事件即可播放其片段',
        },
    },
};

const CAMERA_HELP: WebComponentText = {
    en: 'The list comes from frigate.0 and holds the cameras of all frigate instances. If it stays empty, frigate.0 is not running or does not know any cameras yet.',
    de: 'Die Liste kommt von frigate.0 und enthält die Kameras aller frigate-Instanzen. Bleibt sie leer, läuft frigate.0 nicht oder kennt noch keine Kameras.',
    ru: 'Список приходит от frigate.0 и содержит камеры всех экземпляров frigate. Если он остаётся пустым, frigate.0 не запущен или пока не знает ни одной камеры.',
    pt: 'A lista vem de frigate.0 e contém as câmeras de todas as instâncias frigate. Se ficar vazia, frigate.0 não está em execução ou ainda não conhece nenhuma câmera.',
    nl: "De lijst komt van frigate.0 en bevat de camera's van alle frigate-instanties. Blijft deze leeg, dan draait frigate.0 niet of kent nog geen camera's.",
    fr: "La liste provient de frigate.0 et contient les caméras de toutes les instances frigate. Si elle reste vide, frigate.0 n'est pas démarré ou ne connaît encore aucune caméra.",
    it: "L'elenco proviene da frigate.0 e contiene le telecamere di tutte le istanze frigate. Se rimane vuoto, frigate.0 non è in esecuzione o non conosce ancora alcuna telecamera.",
    es: 'La lista proviene de frigate.0 y contiene las cámaras de todas las instancias frigate. Si permanece vacía, frigate.0 no está en ejecución o aún no conoce ninguna cámara.',
    pl: 'Lista pochodzi z frigate.0 i zawiera kamery wszystkich instancji frigate. Jeśli pozostaje pusta, frigate.0 nie działa lub nie zna jeszcze żadnych kamer.',
    uk: 'Список надходить від frigate.0 і містить камери всіх екземплярів frigate. Якщо він залишається порожнім, frigate.0 не запущено або він ще не знає жодної камери.',
    'zh-cn':
        '列表来自 frigate.0，包含所有 frigate 实例的摄像机。如果一直为空，说明 frigate.0 未运行或尚未发现任何摄像机。',
};

const SHOW_NAME: WebComponentText = {
    en: 'Show name',
    de: 'Namen anzeigen',
    ru: 'Показывать название',
    pt: 'Mostrar nome',
    nl: 'Naam tonen',
    fr: 'Afficher le nom',
    it: 'Mostra nome',
    es: 'Mostrar nombre',
    pl: 'Pokaż nazwę',
    uk: 'Показувати назву',
    'zh-cn': '显示名称',
};

const HEIGHT: WebComponentText = {
    en: 'Picture height (px)',
    de: 'Bildhöhe (px)',
    ru: 'Высота изображения (px)',
    pt: 'Altura da imagem (px)',
    nl: 'Beeldhoogte (px)',
    fr: "Hauteur de l'image (px)",
    it: "Altezza dell'immagine (px)",
    es: 'Altura de la imagen (px)',
    pl: 'Wysokość obrazu (px)',
    uk: 'Висота зображення (px)',
    'zh-cn': '图像高度（像素）',
};

const HEIGHT_HELP: WebComponentText = {
    en: `Frigate scales the picture of the tile down to this height. A smaller picture loads faster; the enlarged view always asks for ${FULL_HEIGHT} px.`,
    de: `Frigate verkleinert das Bild der Kachel auf diese Höhe. Ein kleineres Bild lädt schneller; die vergrößerte Ansicht fragt immer ${FULL_HEIGHT} px an.`,
    ru: `Frigate уменьшает изображение плитки до этой высоты. Меньшее изображение загружается быстрее; увеличенный вид всегда запрашивает ${FULL_HEIGHT} px.`,
    pt: `O Frigate reduz a imagem do bloco para esta altura. Uma imagem menor carrega mais rápido; a vista ampliada pede sempre ${FULL_HEIGHT} px.`,
    nl: `Frigate verkleint het beeld van de tegel tot deze hoogte. Een kleiner beeld laadt sneller; de vergrote weergave vraagt altijd ${FULL_HEIGHT} px.`,
    fr: `Frigate réduit l'image de la tuile à cette hauteur. Une image plus petite se charge plus vite ; la vue agrandie demande toujours ${FULL_HEIGHT} px.`,
    it: `Frigate riduce l'immagine del riquadro a questa altezza. Un'immagine più piccola si carica più velocemente; la vista ingrandita chiede sempre ${FULL_HEIGHT} px.`,
    es: `Frigate reduce la imagen del mosaico a esta altura. Una imagen más pequeña carga más rápido; la vista ampliada pide siempre ${FULL_HEIGHT} px.`,
    pl: `Frigate zmniejsza obraz kafelka do tej wysokości. Mniejszy obraz ładuje się szybciej; powiększony widok zawsze pobiera ${FULL_HEIGHT} px.`,
    uk: `Frigate зменшує зображення плитки до цієї висоти. Менше зображення завантажується швидше; збільшений вигляд завжди запитує ${FULL_HEIGHT} px.`,
    'zh-cn': `Frigate 将磁贴的图像缩小到此高度。图像越小加载越快；放大视图始终请求 ${FULL_HEIGHT} 像素。`,
};

const EVENTS_HEADER: WebComponentText = {
    en: 'Events',
    de: 'Ereignisse',
    ru: 'События',
    pt: 'Eventos',
    nl: 'Gebeurtenissen',
    fr: 'Événements',
    it: 'Eventi',
    es: 'Eventos',
    pl: 'Zdarzenia',
    uk: 'Події',
    'zh-cn': '事件',
};

const EVENTS_HINT: WebComponentText = {
    en: 'The events are the history the adapter keeps of the camera (<camera>.history.json). How many it keeps is set in the settings of the instance ("Number of last Events History"); without "Event history per camera" they come from the history of all cameras.',
    de: 'Die Ereignisse sind die Historie, die der Adapter von der Kamera führt (<Kamera>.history.json). Wie viele er führt, steht in den Einstellungen der Instanz („Anzahl der letzten Ereignisse in der Historie“); ohne „Ereignis-Historie pro Kamera“ kommen sie aus der Historie aller Kameras.',
    ru: 'События — это история, которую адаптер ведёт для камеры (<камера>.history.json). Сколько событий хранится, задаётся в настройках экземпляра («Количество последних событий в истории»); без «История событий по каждой камере» они берутся из истории всех камер.',
    pt: 'Os eventos são o histórico que o adaptador guarda da câmera (<câmera>.history.json). Quantos guarda é definido nas configurações da instância («Número dos últimos eventos do histórico»); sem «Histórico de eventos por câmera» vêm do histórico de todas as câmeras.',
    nl: "De gebeurtenissen zijn de geschiedenis die de adapter van de camera bijhoudt (<camera>.history.json). Hoeveel het er bewaart, staat in de instellingen van de instantie („Aantal laatste evenementen in geschiedenis”); zonder „Gebeurtenisgeschiedenis per camera” komen ze uit de geschiedenis van alle camera's.",
    fr: "Les événements sont l'historique que l'adaptateur conserve de la caméra (<caméra>.history.json). Leur nombre se règle dans les paramètres de l'instance (« Nombre des derniers événements dans l'historique ») ; sans « Historique des événements par caméra », ils proviennent de l'historique de toutes les caméras.",
    it: "Gli eventi sono la cronologia che l'adattatore conserva della telecamera (<telecamera>.history.json). Quanti ne conserva si imposta nelle impostazioni dell'istanza («Numero degli ultimi eventi nella cronologia»); senza «Cronologia eventi per telecamera» provengono dalla cronologia di tutte le telecamere.",
    es: 'Los eventos son el historial que el adaptador guarda de la cámara (<cámara>.history.json). Cuántos guarda se ajusta en la configuración de la instancia («Número de últimos eventos en el historial»); sin «Historial de eventos por cámara» proceden del historial de todas las cámaras.',
    pl: 'Zdarzenia to historia, którą adapter prowadzi dla kamery (<kamera>.history.json). Ile ich przechowuje, ustawia się w ustawieniach instancji („Liczba ostatnich wydarzeń Historia”); bez „Historia zdarzeń dla każdej kamery” pochodzą z historii wszystkich kamer.',
    uk: 'Події — це історія, яку адаптер веде для камери (<камера>.history.json). Скільки їх зберігається, задається в налаштуваннях екземпляра («Кількість останніх подій в історії»); без «Історія подій для кожної камери» вони беруться з історії всіх камер.',
    'zh-cn':
        '事件是适配器为该摄像机保存的历史记录（<摄像机>.history.json）。保存的数量在实例设置中设定（“最近事件历史数量”）；未启用“每个摄像机的事件历史”时，事件取自所有摄像机的历史记录。',
};

const MAX_EVENTS_LABEL: WebComponentText = {
    en: 'Number of events',
    de: 'Anzahl der Ereignisse',
    ru: 'Количество событий',
    pt: 'Número de eventos',
    nl: 'Aantal gebeurtenissen',
    fr: "Nombre d'événements",
    it: 'Numero di eventi',
    es: 'Número de eventos',
    pl: 'Liczba zdarzeń',
    uk: 'Кількість подій',
    'zh-cn': '事件数量',
};

const MAX_EVENTS_HELP: WebComponentText = {
    en: 'At most; not more than the adapter keeps',
    de: 'Höchstens; nicht mehr, als der Adapter führt',
    ru: 'Не больше; и не больше, чем хранит адаптер',
    pt: 'No máximo; não mais do que o adaptador guarda',
    nl: 'Hoogstens; niet meer dan de adapter bewaart',
    fr: "Au maximum ; pas plus que ce que l'adaptateur conserve",
    it: "Al massimo; non più di quanti ne conserva l'adattatore",
    es: 'Como máximo; no más de los que guarda el adaptador',
    pl: 'Najwyżej; nie więcej, niż przechowuje adapter',
    uk: 'Щонайбільше; не більше, ніж зберігає адаптер',
    'zh-cn': '最多显示的数量；不超过适配器保存的数量',
};

const LABELS_LABEL: WebComponentText = {
    en: 'Only these objects',
    de: 'Nur diese Objekte',
    ru: 'Только эти объекты',
    pt: 'Apenas estes objetos',
    nl: 'Alleen deze objecten',
    fr: 'Uniquement ces objets',
    it: 'Solo questi oggetti',
    es: 'Solo estos objetos',
    pl: 'Tylko te obiekty',
    uk: "Лише ці об'єкти",
    'zh-cn': '仅这些对象',
};

const LABELS_HELP: WebComponentText = {
    en: 'Labels of Frigate or recognized names, comma separated, e.g. person, car. Empty: all events',
    de: 'Labels von Frigate oder erkannte Namen, durch Komma getrennt, z. B. person, car. Leer: alle Ereignisse',
    ru: 'Метки Frigate или распознанные имена через запятую, например person, car. Пусто: все события',
    pt: 'Rótulos do Frigate ou nomes reconhecidos, separados por vírgulas, p. ex. person, car. Vazio: todos os eventos',
    nl: "Labels van Frigate of herkende namen, gescheiden door komma's, bijv. person, car. Leeg: alle gebeurtenissen",
    fr: 'Étiquettes de Frigate ou noms reconnus, séparés par des virgules, p. ex. person, car. Vide : tous les événements',
    it: 'Etichette di Frigate o nomi riconosciuti, separati da virgole, ad es. person, car. Vuoto: tutti gli eventi',
    es: 'Etiquetas de Frigate o nombres reconocidos, separados por comas, p. ej. person, car. Vacío: todos los eventos',
    pl: 'Etykiety Frigate lub rozpoznane imiona, oddzielone przecinkami, np. person, car. Puste: wszystkie zdarzenia',
    uk: 'Мітки Frigate або розпізнані імена через кому, напр. person, car. Порожньо: усі події',
    'zh-cn': 'Frigate 的标签或识别出的名称，以逗号分隔，例如 person, car。留空：所有事件',
};

const POSITION_LABEL: WebComponentText = {
    en: 'Position of the events',
    de: 'Position der Ereignisse',
    ru: 'Расположение событий',
    pt: 'Posição dos eventos',
    nl: 'Positie van de gebeurtenissen',
    fr: 'Position des événements',
    it: 'Posizione degli eventi',
    es: 'Posición de los eventos',
    pl: 'Położenie zdarzeń',
    uk: 'Розташування подій',
    'zh-cn': '事件的位置',
};

const POSITION_HELP: WebComponentText = {
    en: 'Automatic: beside the picture where the box is more than twice as wide as high, else below it',
    de: 'Automatisch: neben dem Bild, wenn die Fläche mehr als doppelt so breit wie hoch ist, sonst darunter',
    ru: 'Автоматически: рядом с изображением, если область более чем вдвое шире своей высоты, иначе под ним',
    pt: 'Automático: ao lado da imagem quando a área é mais do dobro mais larga do que alta, senão abaixo dela',
    nl: 'Automatisch: naast het beeld als het vlak meer dan twee keer zo breed als hoog is, anders eronder',
    fr: "Automatique : à côté de l'image si la zone est plus de deux fois plus large que haute, sinon en dessous",
    it: "Automatico: accanto all'immagine se l'area è più del doppio larga che alta, altrimenti sotto",
    es: 'Automático: junto a la imagen si el área es más del doble de ancha que de alta; si no, debajo',
    pl: 'Automatycznie: obok obrazu, gdy obszar jest ponad dwa razy szerszy niż wysoki, w przeciwnym razie pod nim',
    uk: 'Автоматично: поруч із зображенням, якщо область більш ніж удвічі ширша за висоту, інакше під ним',
    'zh-cn': '自动：区域宽度超过高度两倍时显示在图像旁边，否则显示在下方',
};

const POSITIONS: Record<HistoryPosition, WebComponentText> = {
    auto: {
        en: 'Automatic',
        de: 'Automatisch',
        ru: 'Автоматически',
        pt: 'Automático',
        nl: 'Automatisch',
        fr: 'Automatique',
        it: 'Automatico',
        es: 'Automático',
        pl: 'Automatycznie',
        uk: 'Автоматично',
        'zh-cn': '自动',
    },
    bottom: {
        en: 'Below the picture',
        de: 'Unter dem Bild',
        ru: 'Под изображением',
        pt: 'Abaixo da imagem',
        nl: 'Onder het beeld',
        fr: "Sous l'image",
        it: "Sotto l'immagine",
        es: 'Debajo de la imagen',
        pl: 'Pod obrazem',
        uk: 'Під зображенням',
        'zh-cn': '图像下方',
    },
    right: {
        en: 'Beside the picture',
        de: 'Neben dem Bild',
        ru: 'Рядом с изображением',
        pt: 'Ao lado da imagem',
        nl: 'Naast het beeld',
        fr: "À côté de l'image",
        it: "Accanto all'immagine",
        es: 'Junto a la imagen',
        pl: 'Obok obrazu',
        uk: 'Поруч із зображенням',
        'zh-cn': '图像旁边',
    },
};

const CLIPS_LABEL: WebComponentText = {
    en: 'Play the clip of an event',
    de: 'Clip eines Ereignisses abspielen',
    ru: 'Воспроизводить клип события',
    pt: 'Reproduzir o clipe de um evento',
    nl: 'De clip van een gebeurtenis afspelen',
    fr: "Lire le clip d'un événement",
    it: 'Riproduci la clip di un evento',
    es: 'Reproducir el clip de un evento',
    pl: 'Odtwarzaj klip zdarzenia',
    uk: 'Відтворювати кліп події',
    'zh-cn': '播放事件的片段',
};

const CLIPS_HELP: WebComponentText = {
    en: 'A click on an event plays its clip from the camera proxy of the web adapter, like the live picture. Off, or where the clip cannot be loaded (ioBroker cloud, no web instance): the snapshot of the event',
    de: 'Ein Klick auf ein Ereignis spielt seinen Clip über den Kamera-Proxy des Web-Adapters ab, wie das Livebild. Aus, oder wo der Clip nicht geladen werden kann (ioBroker-Cloud, keine Web-Instanz): das Standbild des Ereignisses',
    ru: 'Щелчок по событию воспроизводит его клип через прокси камер веб-адаптера, как живое изображение. Выключено или если клип не загружается (облако ioBroker, нет веб-экземпляра): снимок события',
    pt: 'Um clique num evento reproduz o seu clipe através do proxy de câmeras do adaptador web, como a imagem ao vivo. Desligado, ou quando o clipe não pode ser carregado (nuvem ioBroker, sem instância web): o instantâneo do evento',
    nl: 'Een klik op een gebeurtenis speelt de clip af via de cameraproxy van de web-adapter, zoals het livebeeld. Uit, of waar de clip niet kan worden geladen (ioBroker-cloud, geen web-instantie): de momentopname van de gebeurtenis',
    fr: "Un clic sur un événement lit son clip via le proxy des caméras de l'adaptateur web, comme l'image en direct. Désactivé, ou si le clip ne peut pas être chargé (cloud ioBroker, pas d'instance web) : l'instantané de l'événement",
    it: "Un clic su un evento ne riproduce la clip tramite il proxy delle telecamere dell'adattatore web, come l'immagine dal vivo. Disattivato, o se la clip non può essere caricata (cloud ioBroker, nessuna istanza web): l'istantanea dell'evento",
    es: 'Un clic en un evento reproduce su clip a través del proxy de cámaras del adaptador web, como la imagen en vivo. Desactivado, o si el clip no se puede cargar (nube de ioBroker, sin instancia web): la instantánea del evento',
    pl: 'Kliknięcie zdarzenia odtwarza jego klip przez proxy kamer adaptera web, tak jak obraz na żywo. Wyłączone lub gdy klipu nie da się wczytać (chmura ioBroker, brak instancji web): zdjęcie zdarzenia',
    uk: 'Клік по події відтворює її кліп через проксі камер веб-адаптера, як живе зображення. Вимкнено або якщо кліп не завантажується (хмара ioBroker, немає веб-екземпляра): знімок події',
    'zh-cn':
        '点击事件会通过 web 适配器的摄像机代理播放其片段，与实时画面相同。关闭时，或无法加载片段时（ioBroker 云、没有 web 实例）：显示事件的快照',
};

/** The settings of all components: which camera, its name, the size of the picture and what Frigate draws in */
function cameraItems(devices: ManifestTexts['devices']): Record<string, WebComponentSetting> {
    return {
        camera: {
            // a drop-down of the cameras: the host asks frigate.0 (`frigate:getCameras` in src/main.ts). The
            // value is the device of the camera, frigate.<n>.<camera>, of every instance - the object ID the
            // field held before, so a tile keeps its camera; the element takes the instance from it
            type: 'selectSendTo',
            command: 'frigate:getCameras',
            data: { ids: true },
            label: devices('frigate_camera'),
            help: CAMERA_HELP,
        },
        showName: {
            type: 'checkbox',
            default: true,
            label: SHOW_NAME,
        },
        name: {
            type: 'text',
            label: devices('frigate_name'),
            help: devices('frigate_name_help'),
            hidden: 'data.showName === false',
        },
        height: {
            type: 'select',
            default: String(DEFAULT_HEIGHT),
            options: HEIGHTS.map(height => ({ value: height, label: `${height} px` })),
            label: HEIGHT,
            help: HEIGHT_HELP,
        },
        bbox: {
            type: 'checkbox',
            default: false,
            label: devices('frigate_bbox'),
        },
        timestamp: {
            type: 'checkbox',
            default: false,
            label: devices('frigate_timestamp'),
        },
    };
}

function snapshotSettings(devices: ManifestTexts['devices']): WebComponentSettingsPanel {
    return {
        type: 'panel',
        items: {
            ...cameraItems(devices),
            pollingInterval: {
                type: 'number',
                default: 2000,
                min: 500,
                max: 600000,
                label: devices('frigate_pollingInterval'),
                help: devices('frigate_pollingInterval_help'),
            },
            dialogPollingInterval: {
                type: 'number',
                default: 500,
                min: 200,
                max: 600000,
                label: devices('frigate_dialogPollingInterval'),
                help: devices('frigate_dialogPollingInterval_help'),
            },
        },
    };
}

function liveSettings(devices: ManifestTexts['devices']): WebComponentSettingsPanel {
    return {
        type: 'panel',
        items: {
            ...cameraItems(devices),
            _webHint: {
                type: 'staticText',
                text: devices('frigate_live_needs_web'),
            },
            _fallbackHint: {
                type: 'staticText',
                text: devices('frigate_live_fallback'),
            },
            webUrl: {
                type: 'text',
                label: devices('frigate_webUrl'),
                help: devices('frigate_webUrl_help'),
            },
            fps: {
                type: 'number',
                default: 5,
                min: 1,
                max: 30,
                label: devices('frigate_fps'),
                help: devices('frigate_fps_help'),
            },
        },
    };
}

/** The live picture of `<iob-frigate-live>`, and the events */
function historySettings(devices: ManifestTexts['devices']): WebComponentSettingsPanel {
    return {
        type: 'panel',
        items: {
            ...liveSettings(devices).items,
            _eventsHeader: {
                type: 'header',
                text: EVENTS_HEADER,
            },
            _eventsHint: {
                type: 'staticText',
                text: EVENTS_HINT,
            },
            maxEvents: {
                type: 'number',
                default: DEFAULT_MAX_EVENTS,
                min: 1,
                max: MAX_EVENTS,
                label: MAX_EVENTS_LABEL,
                help: MAX_EVENTS_HELP,
            },
            labels: {
                type: 'text',
                label: LABELS_LABEL,
                help: LABELS_HELP,
            },
            position: {
                type: 'select',
                default: 'auto',
                options: (Object.keys(POSITIONS) as HistoryPosition[]).map(value => ({
                    value,
                    label: POSITIONS[value],
                })),
                label: POSITION_LABEL,
                help: POSITION_HELP,
            },
            clips: {
                type: 'checkbox',
                default: true,
                label: CLIPS_LABEL,
                help: CLIPS_HELP,
            },
        },
    };
}

/**
 * The settings of a component
 *
 * @param component which one
 * @param devices a word of the devices widgets
 */
function getSettings(component: ComponentName, devices: ManifestTexts['devices']): WebComponentSettingsPanel {
    switch (component) {
        case 'frigate-live':
            return liveSettings(devices);
        case 'frigate-history':
            return historySettings(devices);
        default:
            return snapshotSettings(devices);
    }
}

/**
 * The manifest of a component
 *
 * @param component which one
 * @param texts the words of the devices widget of the same name
 */
export function buildManifest(component: ComponentName, texts: ManifestTexts): WebComponentManifest {
    const own = texts.widget || OWN_TEXTS[component];
    if (!own) {
        throw new Error(`${component} has neither a devices widget nor a name of its own`);
    }
    return {
        $schema: 'https://raw.githubusercontent.com/ioBroker/web-components/main/schemas/manifest.json',
        manifestVersion: 1,
        tag: TAGS[component],
        name: own.name,
        description: own.description,
        // relative to this file: /adapter/frigate/frigate.png
        icon: '../frigate.png',
        module: getModuleFile(component),
        // a 16:9 picture with its name below, as a tile of a dashboard; the events need a row more
        size: component === 'frigate-history' ? { width: 480, height: 400 } : { width: 400, height: 250 },
        settings: getSettings(component, texts.devices),
    };
}
