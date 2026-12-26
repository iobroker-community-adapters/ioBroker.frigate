![Logo](../../admin/frigate.png)

# ioBroker.frigate — Dokumentation

Adapter für [Frigate NVR](https://frigate.video/) — ein quelloffenes, selbst gehostetes Videoüberwachungssystem mit KI-gestützter Objekterkennung.

## Inhaltsverzeichnis

- [Einrichtung](#einrichtung)
  - [Eingebauter MQTT-Broker](#eingebauter-mqtt-broker-standard)
  - [Externer MQTT-Broker](#externer-mqtt-broker)
  - [Frigate API-Authentifizierung](#frigate-api-authentifizierung)
- [States-Referenz](#states-referenz)
  - [Statistiken](#statistiken)
  - [Events](#events)
  - [Kamera-States](#kamera-states)
  - [Kamera-Fernsteuerung](#kamera-fernsteuerung)
  - [Zonen](#zonen)
  - [Erkannte Namen](#erkannte-namen)
  - [Frigate Benachrichtigungssteuerung](#frigate-benachrichtigungssteuerung)
  - [Automatisch verfügbare States](#automatisch-verfügbare-states)
- [Benachrichtigungen](#benachrichtigungen)
  - [Unterstützte Dienste](#unterstützte-dienste)
  - [Konfiguration](#benachrichtigungs-konfiguration)
  - [Textvorlage](#textvorlage-für-benachrichtigungen)
- [Integration](#integration)
  - [Live-Ansicht über den Web-Adapter](#live-ansicht-über-den-web-adapter)
  - [Geräte-Manager-Widgets](#geräte-manager-widgets)
  - [Web-Komponenten](#web-komponenten)
  - [vis-Integration](#vis-integration)
  - [Skripte & Automatisierung](#skripte--automatisierung)
- [Voraussetzungen](#voraussetzungen)
- [FAQ](#faq)

---

## Einrichtung

Der Adapter unterstützt zwei MQTT-Modi zur Kommunikation mit Frigate.

### Eingebauter MQTT-Broker (Standard)

Der Adapter betreibt einen eigenen MQTT-Broker. Frigate verbindet sich direkt damit.

1. Frigate-URL in den Adapter-Einstellungen eingeben (z.B. `192.168.178.2:5000`)
2. MQTT-Port festlegen (Standard: `1883`)
3. In Frigates `config.yml` die Verbindung zu ioBroker konfigurieren:

```yaml
mqtt:
  host: <ioBroker IP-Adresse>
  port: 1883
```

4. Frigate und den Adapter starten. Im Adapter-Log sollte "New client" erscheinen.

### Externer MQTT-Broker

Wenn bereits ein MQTT-Broker (z.B. Mosquitto) läuft, kann der Adapter sich als Client damit verbinden.

1. **MQTT-Modus** auf `Externer MQTT-Broker` stellen
2. Broker-Host eingeben (z.B. `192.168.1.100` oder `mqtt://192.168.1.100:1883`)
3. Optional Benutzername und Passwort eingeben
4. **MQTT-Topic-Prefix** setzen falls Frigate einen eigenen verwendet (Standard: `frigate`)
5. Frigate-URL wie gewohnt eingeben

### Frigate API-Authentifizierung

Wenn deine Frigate-Instanz Authentifizierung aktiviert hat (typischerweise auf Port 8971 mit HTTPS), kannst du den Adapter so konfigurieren, dass er sich automatisch anmeldet.

1. Frigate-URL mit `https://` Prefix eingeben (z.B. `https://192.168.178.26:8971`)
2. **Frigate Benutzername** und **Frigate Passwort** eingeben
3. Der Adapter meldet sich über `POST /api/login` an und verwendet den JWT-Token für alle API-Aufrufe

Wenn die Felder leer bleiben, wird kein Login durchgeführt und der Adapter funktioniert wie bisher (unauthentifizierter Zugriff auf Port 5000).

Der Adapter aktualisiert den Token automatisch wenn er abläuft (bei 401-Antwort wird erneut eingeloggt und der Request wiederholt).

**Hinweis:** Selbstsignierte Zertifikate werden akzeptiert. Wenn kein HTTPS verwendet wird, die URL ohne Prefix eingeben (z.B. `192.168.178.26:5000`) — der Adapter verwendet standardmäßig HTTP.

---

## States-Referenz

### Statistiken

`frigate.0.stats.*` — Allgemeine Systeminformationen, alle paar Sekunden aktualisiert.

| State                                    | Beschreibung                                    | Einheit  |
|------------------------------------------|-------------------------------------------------|----------|
| `stats.cameras.<name>.camera_fps`        | Bilder pro Sekunde vom Kamera-Feed              | fps      |
| `stats.cameras.<name>.process_fps`       | Verarbeitete Bilder pro Sekunde                 | fps      |
| `stats.cameras.<name>.skipped_fps`       | Übersprungene Bilder (Verarbeitungsüberlastung) | fps      |
| `stats.cameras.<name>.detection_fps`     | Objekterkennung pro Sekunde                     | fps      |
| `stats.cameras.<name>.detection_enabled` | Objekterkennung aktiv                           | —        |
| `stats.cameras.<name>.audio_dBFS`        | Audio-Pegel                                     | dBFS     |
| `stats.cameras.<name>.audio_rms`         | Audio-RMS-Amplitude                             | —        |
| `stats.detectors.<name>.inference_speed` | Zeit pro Inferenz                               | ms       |
| `stats.service.uptime`                   | Laufzeit des Dienstes                           | s        |
| `stats.service.version`                  | Frigate-Version                                 | —        |
| `stats.service.storage.<mount>.total`    | Gesamtspeicher                                  | MB       |
| `stats.service.storage.<mount>.used`     | Belegter Speicher                               | MB       |
| `stats.service.storage.<mount>.free`     | Freier Speicher                                 | MB       |

### Events

`frigate.0.events.*` — Letztes Event mit Vorher/Nachher-Informationen.

| State                       | Beschreibung                     |
|-----------------------------|----------------------------------|
| `events.after.camera`       | Kamera die das Event erkannt hat |
| `events.after.label`        | Objekttyp (person, car, etc.)    |
| `events.after.top_score`    | Höchster Konfidenzwert           |
| `events.after.has_snapshot` | Snapshot verfügbar               |
| `events.after.has_clip`     | Clip verfügbar                   |
| `events.history.json`       | JSON-Array der letzten X Events  |
| `events.history.01.*` …     | Dieselben Events als einzelne States |
| `<cam>.history.json`        | JSON-Array der letzten X Events dieser Kamera |
| `<cam>.history.01.*` …      | Dieselben Events als einzelne States |

Als einzelne States belegt jedes Event etwa 34 Objekte, und es sind (Kameras + 1) × X Events. Bei vielen Kameras wird so die Grenze überschritten, ab der ioBroker vor zu vielen Objekten warnt (5000 pro Instanz). Zwei Einstellungen im Abschnitt „Event History“ verringern das:
- **Ereignis-Historie pro Kamera** — aus: nur `events.history`, kein `<cam>.history`
- **Ereignis-Historie als einzelne Datenpunkte** — aus: nur die JSON-States `events.history.json` und `<cam>.history.json`

Die Objekte, die nicht mehr gebraucht werden, löscht der Adapter beim Start.

Jedes Event in der History enthält URLs für Snapshots und Clips:
- `websnap` — Snapshot-URL
- `webclip` — Clip-URL (MP4)
- `webm3u8` — HLS-Stream-URL
- `thumbnail` — Base64-kodiertes Vorschaubild

### Kamera-States

`frigate.0.<kamera_name>.*` — Status und Erkennungs-States pro Kamera.

| State                       | Typ     | Schreibbar | Beschreibung                               |
|-----------------------------|---------|------------|--------------------------------------------|
| `<cam>.motion`              | boolean | nein       | Bewegung erkannt                           |
| `<cam>.person`              | number  | nein       | Anzahl erkannter Personen                  |
| `<cam>.car`                 | number  | nein       | Anzahl erkannter Autos                     |
| `<cam>.person_snapshot`     | string  | nein       | Base64-JPEG der letzten Person             |
| `<cam>.detect_state`        | boolean | ja         | Objekterkennung ein/aus                    |
| `<cam>.recordings_state`    | boolean | ja         | Aufnahmen ein/aus                          |
| `<cam>.snapshots_state`     | boolean | ja         | Snapshots ein/aus                          |
| `<cam>.audio_state`         | boolean | ja         | Audioerkennung ein/aus                     |
| `<cam>.birdseye_state`      | boolean | ja         | Birdseye-Ansicht ein/aus                   |
| `<cam>.birdseye_mode_state` | string  | ja         | Birdseye-Modus (objects/continuous/motion) |
| `<cam>.review_status`       | string  | nein       | Aktivitätslevel (NONE/DETECTION/ALERT)     |

### Kamera-Fernsteuerung

`frigate.0.<kamera_name>.remote.*` — Schreibbare States zur Kamerasteuerung.

| State                              | Typ     | Beschreibung                                                        |
|------------------------------------|---------|---------------------------------------------------------------------|
| `remote.ptz`                       | string  | PTZ-Befehle (z.B. `preset_preset1`, `MOVE_LEFT`, `ZOOM_IN`, `STOP`) |
| `remote.createEvent`               | string  | Manuelles Event mit Label erstellen                                 |
| `remote.createEventBody`           | string  | JSON-Body für manuelle Event-Erstellung                             |
| `remote.motionThreshold`           | number  | Bewegungserkennungs-Schwellwert (1-255)                             |
| `remote.motionContourArea`         | number  | Minimale Konturfläche für Bewegung                                  |
| `remote.birdseyeMode`              | string  | Birdseye-Modus (objects, continuous, motion)                        |
| `remote.improveContrast`           | boolean | Kontrastverbesserung für Erkennung                                  |
| `remote.pauseNotifications`        | boolean | Benachrichtigungen für diese Kamera pausieren                       |
| `remote.pauseNotificationsForTime` | number  | Benachrichtigungen für X Minuten pausieren                          |
| `remote.notificationText`          | string  | Eigener Benachrichtigungstext für diese Kamera                      |
| `remote.notificationMinScore`      | number  | Eigener Mindest-Score für Benachrichtigungen                        |

### Zonen

Zonen-Geräte werden automatisch aus der Frigate-Konfiguration erstellt.

Der reine Objektzähler (z.B. `<zone>.person`, `<zone>.car`) kommt direkt aus den MQTT-Occupancy-Topics von Frigate (`frigate/<zone>/<objekt>` und `frigate/<zone>/all`) und entspricht damit immer dem, was Frigate meldet. Zusätzlich liefert der Adapter eine Aufteilung nach aktiv/stehend sowie eine Zusammenfassung, die aus dem Event-Stream abgeleitet werden.

| State                      | Typ     | Beschreibung                                     | Quelle           |
|----------------------------|---------|--------------------------------------------------|------------------|
| `<zone>.person`            | number  | Personen aktuell in der Zone                     | Frigate MQTT     |
| `<zone>.all`               | number  | Alle Objekte aktuell in der Zone                 | Frigate MQTT     |
| `<zone>.person_active`     | number  | Sich aktiv bewegende Personen                    | Event-Aggregator |
| `<zone>.person_stationary` | number  | Stehende Personen                                | Event-Aggregator |
| `<zone>.total_objects`     | number  | Gesamtzahl aller Objekte (aktiv + stehend)       | Event-Aggregator |
| `<zone>.active`            | boolean | Irgendein Objekt in der Zone erkannt             | Event-Aggregator |
| `<zone>.sub_labels`        | string  | Namen, die gerade in der Zone erkannt werden, z. B. `Anna, Daven`; leer, wenn niemand erkannt wird | Event-Aggregator |

Die aktiv/stehend-States nutzen `current_zones` des Objekts und werden auf 0 zurückgesetzt, sobald das Objekt die Zone verlässt oder das Event endet. Für `<zone>.sub_labels` gilt dasselbe.

### Erkannte Namen

Erkennt Frigate eine Person per Gesichtserkennung oder ein bekanntes Kennzeichen, trägt es den Namen als
`sub_label` am Event ein. Daraus pflegt der Adapter für jeden Namen einen Datenpunkt:

| State                | Typ     | Beschreibung                                                          |
|----------------------|---------|-----------------------------------------------------------------------|
| `sub_labels.<name>`  | boolean | `true`, solange ein laufendes Event diesen Namen trägt, egal auf welcher Kamera oder in welcher Zone |

Ist in Frigate die Gesichtserkennung eingeschaltet (`face_recognition.enabled`), liest der Adapter beim
Start die Gesichtsbibliothek (`/api/faces`) und legt für jeden angelernten Namen den Datenpunkt gleich
mit `false` an. So lassen sich Automatisierungen einrichten, bevor die Person das erste Mal erkannt
wurde. Namen, die erst später angelernt werden, und erkannte Kennzeichen erscheinen, sobald Frigate
sie das erste Mal meldet, spätestens aber beim nächsten Start. Aus der Bibliothek gelöschte Namen
entfernt der Adapter nicht, weil Skripte sie noch verwenden könnten.

Punkte und Leerzeichen im Namen werden in der ID zu `_`, der Objektname behält den Originalnamen.
Welche Events laufen, weiß der Adapter nur im Speicher: Nach einem Neustart stehen alle Namen auf
`false`, bis Frigate das Event wieder meldet. Das gilt auch für `<zone>.sub_labels`.

`events.after.sub_label.<name>` gibt es weiterhin unverändert. Das ist aber nur ein Teil des zuletzt
gemeldeten Events und wird nie zurückgesetzt. Für Automatisierungen eignen sich die States oben.

### Frigate Benachrichtigungssteuerung

`frigate.0.notifications.*` — Steuerung des Frigate-eigenen Benachrichtigungssystems.

| State                     | Typ     | Schreibbar | Beschreibung                              |
|---------------------------|---------|------------|-------------------------------------------|
| `notifications.enabled`   | boolean | ja         | Frigate-Benachrichtigungen ein/aus        |
| `notifications.suspend`   | number  | ja         | Für X Minuten unterbrechen                |
| `notifications.suspended` | number  | nein       | UNIX-Zeitstempel wann Unterbrechung endet |

### Automatisch verfügbare States

Diese States werden automatisch erstellt wenn Frigate die entsprechenden MQTT-Topics publiziert:

| State                           | Beschreibung                                       |
|---------------------------------|----------------------------------------------------|
| `<cam>.audio_dBFS`              | Audio-Pegel in dBFS                                |
| `<cam>.audio_rms`               | Audio-RMS-Pegel                                    |
| `<cam>.audio_transcription`     | Transkribierter Audio-Text                         |
| `<cam>.audio_<typ>`             | Audio-Typ-Erkennung (speech, bark, etc.)           |
| `<cam>.status_detect`           | Zustand der Detect-Rolle (online/offline/disabled) |
| `<cam>.status_audio`            | Zustand der Audio-Rolle                            |
| `<cam>.status_record`           | Zustand der Record-Rolle                           |
| `<cam>.classification_<modell>` | Klassifizierungsergebnisse                         |
| `<cam>.ptz_autotracker_active`  | PTZ-Autotracker aktiv                              |

---

## Benachrichtigungen

Der Adapter kann Snapshots und Clips von Events an Nachrichtendienste senden.

### Unterstützte Dienste

- Telegram
- Pushover (nur Snapshots, kein Video)
- Signal (signal-cmb)
- E-Mail (mail)
- Jeder andere ioBroker-Messaging-Adapter

### Benachrichtigungs-Konfiguration

1. Benachrichtigungen in den Adapter-Einstellungen aktivieren
2. Eine oder mehrere Benachrichtigungs-Instanzen eingeben (z.B. `telegram.0`)
3. Optional Benutzernamen/IDs für gezielte Zustellung eingeben
4. Mindest-Score-Schwellwert festlegen (0 = deaktiviert)

Clips werden nach der konfigurierten Wartezeit (Standard: 5 Sekunden) nach Event-Ende gesendet.

**Wichtig:** Die Benachrichtigungs-Instanz (z.B. telegram.0) und der Frigate-Adapter müssen auf dem gleichen Host laufen, da Dateien über das lokale Dateisystem übergeben werden.

### Textvorlage für Benachrichtigungen

Verwende Platzhalter in deinem Benachrichtigungstext:

| Platzhalter  | Beschreibung                             |
|--------------|------------------------------------------|
| `{{source}}` | Kameraname                               |
| `{{type}}`   | Objekttyp (person, car, etc.)            |
| `{{state}}`  | Event-Zustand (Event Before/Event After) |
| `{{status}}` | Event-Status (new/update/end)            |
| `{{score}}`  | Konfidenzwert                            |
| `{{zones}}`  | Betretene Zonen (kommagetrennt)          |

Beispiel: `{{source}}: {{type}} erkannt ({{score}}) in {{zones}}`

---

## Integration

### Live-Ansicht über den Web-Adapter

Der Adapter registriert eine Web-Extension in `ioBroker.web`. Dadurch ist jede Kamera über den
Webserver erreichbar, ohne Frigate selbst nach außen zu öffnen:

| URL | Inhalt |
| --- | --- |
| `http(s)://iobroker-IP:8082/frigate.0/<kamera>/snapshot.jpg` | das aktuelle Bild als JPEG |
| `http(s)://iobroker-IP:8082/frigate.0/<kamera>/stream.mjpeg` | fortlaufendes MJPEG, direkt in einem `<img src="...">` verwendbar |
| `http(s)://iobroker-IP:8082/frigate.0/<kamera>/events/<Ereignis-ID>/clip.mp4` | der Clip eines Ereignisses, in einem `<video src="...">` verwendbar (auch Spulen) |

Die ersten beiden akzeptieren die Query-Parameter des jeweiligen Frigate-Endpunkts, z. B. `?height=480` für ein
kleineres Bild, `?fps=5` zum Begrenzen der Bildrate des Streams oder `?bbox=1&timestamp=1`, damit
Frigate die Objektrahmen und den Zeitstempel ins Bild zeichnet.

Warum der Umweg über den Web-Adapter und nicht direkt die Frigate-URL:

- Frigate lauscht üblicherweise auf `127.0.0.1`, die URL funktioniert dann von keinem anderen Rechner
- Port 8971 verlangt eine Anmeldung — das Token hat der Adapter, nicht der Browser
- ein http-Frigate in einem https-ioBroker.web wird vom Browser als Mixed Content blockiert
- diese Routen liegen hinter der Authentifizierung von ioBroker.web, der Frigate-Port nicht

Die Web-Instanz darf auf einem anderen Host laufen als die Frigate-Instanz. Dann wird eine Adresse aus den
Einstellungen, die nur „dieser Rechner“ bedeutet - `0.0.0.0` bei Frigate in Docker, `localhost` oder
`127.0.0.1` -, durch die Adresse des Hosts der Frigate-Instanz ersetzt, bevorzugt die in einem Netz des
Web-Hosts. Frigate muss dann unter dieser Adresse erreichbar sein, nicht nur auf `127.0.0.1`.

Zu beachten: Frigate kodiert den MJPEG-Stream für jeden Betrachter separat. Für ein dauerhaft
laufendes Dashboard ist ein alle paar Sekunden neu geladener Snapshot die sparsamere Wahl; MJPEG
lohnt sich für die Momente, in denen wirklich jemand hinsieht.

### Geräte-Manager-Widgets

Der Adapter bringt zwei Widgets für **ioBroker.devices** mit. Bei beiden wird die Kamera als
gewöhnliches Objekt unterhalb des `frigate`-Namespace ausgewählt (z. B. `frigate.0.einfahrt`), und
beide können Frigate die Objektrahmen und den Zeitstempel ins Bild zeichnen lassen.

- **Frigate-Standbild** (Frigate Snapshot) — lädt in einem einstellbaren Intervall ein Standbild neu. Es fragt den Adapter
  über den ioBroker-Socket, funktioniert also überall dort, wo die Geräte-Oberfläche läuft, auch im
  Admin, und nutzt die Frigate-Anmeldung des Adapters mit.
- **Frigate-Livebild** (Frigate Live) — zeigt den MJPEG-Stream, den der Browser selbst dekodiert. Der Stream kommt vom
  **web**-Adapter, den die Geräte-Oberfläche nur erreicht, wenn sie in einer Web-Instanz läuft. Läuft
  sie im Admin — der Normalfall —, muss die Web-Instanz in den Widget-Einstellungen eingetragen
  werden, z. B. `http://192.168.1.5:8082`.
  Lässt sich der Stream nicht laden, schaltet das Widget von selbst auf Einzelbilder über den Socket
  um. Über die ioBroker-Cloud (iobroker.pro / iobroker.net) ist das immer so, denn die Cloud kann
  keinen Stream durchreichen; sonst z. B. dann, wenn der Browser die Web-Instanz nicht erreicht oder
  den http-Stream in einem https-Admin blockiert. Die eingestellte Bildrate legt dann fest, wie oft ein
  Bild abgefragt wird.

Im Zweifel das Snapshot-Widget nehmen, das hat diese Einschränkung nicht.

Ein Klick auf die Kachel öffnet die Kamera groß in einem Dialog. Hat die Kamera Ereignisse, liegt dort unter dem
Bild die Leiste der letzten zehn, „Live“ zuerst; ohne Ereignisse zeigt der Dialog nur das Bild. Ein Klick auf ein
Ereignis zeigt es an der Stelle des Bilds: im Livebild-Widget den Clip, oder das Standbild, wo es keinen gibt oder
er nicht geladen werden kann, im Standbild-Widget immer das Standbild des Ereignisses, denn die Clips kommen vom
Web-Adapter. ‹ › und die Pfeiltasten blättern durch die Ereignisse. Die Ereignisse sind die Historie des Adapters,
siehe „Ereignis-Historie pro Kamera“.

### Web-Komponenten

Beide Widgets gibt es auch als Web-Komponenten (`@iobroker/web-components`) für **Aura** und jede andere
Oberfläche, die sie anzeigt (vis-2, Admin, Geräte): `<iob-frigate-snapshot>` („Frigate-Standbild“) und
`<iob-frigate-live>` („Frigate-Livebild“). Sie holen ihre Bilder genau wie die Geräte-Manager-Widgets
oben - das Standbild über den Socket, das Livebild vom Kamera-Proxy des Web-Adapters mit demselben
Rückfall auf Einzelbilder. Die Geräte-Oberfläche bietet weiterhin ihre eigenen Widgets an.

| Einstellung | |
| --- | --- |
| Kamera | eine Liste der Kameras aller frigate-Instanzen, die `frigate.0` liefert (`frigate:getCameras` mit `{ ids: true }`); gespeichert wird das Gerät der Kamera, z. B. `frigate.0.einfahrt`, die Instanz ergibt sich daraus |
| Namen anzeigen, Name | der Name unter dem Bild; leer: der Name der Kamera |
| Bildhöhe | die Höhe, auf die Frigate das Bild der Kachel verkleinert, 240 bis 1080 px (480) |
| Objektrahmen / Zeitstempel einzeichnen | lässt Frigate sie ins Bild zeichnen |
| Abrufintervall Kachel / Vollbild | nur `<iob-frigate-snapshot>`: wie im Widget |
| Web-Instanz, Bilder pro Sekunde | nur `<iob-frigate-live>`: wie im Widget |

Ein Klick zeigt die Kamera vergrößert in einem Dialog der Oberfläche (720 px), mit der Leiste der
Ereignisse wie in den Widgets oben, falls es welche gibt. Vorher sendet das Element
das Ereignis `frigate-camera-click` mit `{ instance, camera }`; eine Oberfläche, die `preventDefault()`
aufruft, zeigt die Kamera selbst an.

#### Kamera mit Verlauf

`<iob-frigate-history>` („Frigate-Kamera mit Verlauf“) zeigt das Livebild wie `<iob-frigate-live>` und
daneben die letzten Ereignisse der Kamera: eine Leiste mit Vorschaubildern, das neueste zuerst, jeweils
mit dem erkannten Objekt (oder dem erkannten Namen) und der Uhrzeit, einem ▶, wenn es einen Clip gibt, und
einem roten Punkt, solange das Ereignis noch läuft. Neue Ereignisse erscheinen von selbst. Die Leiste liegt
unter dem Bild, oder daneben, wenn die Fläche mehr als doppelt so breit wie hoch ist.

Auf der Kachel ist die Leiste eine Übersicht: Ein Klick irgendwo auf die Kachel öffnet einen Dialog der
Oberfläche mit dem Livebild in groß und darunter der Leiste der Ereignisse, „Live“ zuerst. Ein Klick auf
ein Ereignis zeigt es an der Stelle des Livebilds: den Clip, oder das Standbild, wo es keinen gibt, mit
Objekt, Wahrscheinlichkeit, Zeit, Dauer, Zonen und, falls vorhanden, der Beschreibung von Frigates GenAI.
‹ › und die Pfeiltasten blättern zu neueren und älteren Ereignissen und zurück zu Live, Pos1 springt zu
Live, Ende zum ältesten Ereignis. Solange ein Ereignis angezeigt wird, holt der Dialog kein Livebild.
Bevor der Dialog aufgeht, sendet das Element wie die anderen Komponenten das Ereignis
`frigate-camera-click` mit `{ instance, camera }`; eine Oberfläche, die `preventDefault()` aufruft, zeigt
die Kamera selbst an.

Die Ereignisse sind die Historie, die der Adapter von der Kamera führt (`<kamera>.history.json`); das
Element braucht für die Liste also keine Anfrage. Wie viele es sind, steht in den Instanzeinstellungen
(„Anzahl der letzten Ereignisse in der Historie“). Ist „Ereignis-Historie pro Kamera“ aus, kommen sie aus
`events.history.json`, den letzten Ereignissen aller Kameras zusammen - pro Kamera also weniger. Die
Vorschaubilder und Standbilder kommen über den Socket (Nachricht `frigate:getEventPicture`), der Clip vom
Kamera-Proxy des Web-Adapters wie der Livestream. Wo der Clip nicht geladen werden kann - über die
ioBroker-Cloud, ohne Web-Instanz - wird stattdessen das Standbild gezeigt.

| Einstellung | |
| --- | --- |
| Kamera, Name, Bild, Web-Instanz, Bilder pro Sekunde | wie bei `<iob-frigate-live>` |
| Anzahl der Ereignisse | höchstens so viele, 1 bis 50 (10) |
| Nur diese Objekte | Labels von Frigate oder erkannte Namen, durch Komma getrennt, z. B. `person, car`; leer: alle |
| Position der Ereignisse | automatisch, unter oder neben dem Bild |
| Clip eines Ereignisses abspielen | aus: nur das Standbild |

### vis-Integration

**Snapshot:**
```
String img src → Object ID: frigate.0.kamera_name.person_snapshot
String img src → Object ID: frigate.0.events.history.01.thumbnail
```

**Clip:**
```html
<video width="100%" height="auto" src="{frigate.0.events.history.01.webclip}" autoplay muted></video>
```

**Personenanzahl:**
```
Value → Object ID: frigate.0.kamera_name.person
```

**Zonen-Aktivität:**
```
Indicator → Object ID: frigate.0.Vorgarten.active
Value → Object ID: frigate.0.Vorgarten.person
```

### Skripte & Automatisierung

Beispiel: Licht einschalten wenn Person in Zone erkannt wird:

```javascript
on({ id: 'frigate.0.Vorgarten.active', val: true }, () => {
    setState('hm-rpc.0.ABC1234567.1.STATE', true);
    log('Person im Vorgarten erkannt');
});
```

Beispiel: Benachrichtigung senden wenn Personenanzahl in Zone Schwellwert überschreitet:

```javascript
on({ id: 'frigate.0.Vorgarten.person', change: 'ne' }, (obj) => {
    if (obj.state.val >= 3) {
        sendTo('telegram.0', { text: `Warnung: ${obj.state.val} Personen im Vorgarten!` });
    }
});
```

---

## Voraussetzungen

| Komponente    | Mindestversion |
|---------------|----------------|
| Node.js       | >= 20          |
| js-controller | >= 6.0.5       |
| Admin         | >= 7.7.29      |
| Frigate       | >= 0.14        |

---

## FAQ

**F: Der Adapter zeigt "cannot find start file" bei Installation von GitHub.**
A: Diese Version enthält das Build-Verzeichnis. Falls der Fehler trotzdem auftritt, führe `npm run build` im Adapter-Verzeichnis aus.

**F: Zonen-Geräte sind leer.**
A: Zonen-States werden erst erstellt wenn Frigate Objekte in diesen Zonen erkennt. Warte auf ein Event in der Zone.

**F: Ich bekomme ENOENT-Fehler bei Snapshots/Clips.**
A: Dieses Problem wurde in v2.3.0 behoben. Aktualisiere auf die neueste Version.

**F: Wie ändere ich den Bewegungserkennungs-Schwellwert?**
A: Setze `frigate.0.<kamera>.remote.motionThreshold` auf einen Wert zwischen 1-255.

**F: Benachrichtigungen werden nicht gesendet.**
A: Stelle sicher, dass die Benachrichtigungs-Instanz (z.B. telegram.0) auf dem gleichen Host wie der Frigate-Adapter läuft. Prüfe ob Benachrichtigungen in den Adapter-Einstellungen aktiviert sind.

**F: ioBroker warnt, dass frigate.0 zu viele Objekte hat.**
A: Die meisten davon gehören zur Event-Historie, siehe [Events](#events). Schalte in den Adapter-Einstellungen „Ereignis-Historie pro Kamera“ oder „Ereignis-Historie als einzelne Datenpunkte“ aus, oder verringere die Anzahl der Events. Die Grenze selbst steht in `system.adapter.frigate.0.objectsWarnLimit`.
