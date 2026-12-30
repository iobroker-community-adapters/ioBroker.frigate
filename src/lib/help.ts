/**
 * The answer of `help`: what the instance answers, written for an AI agent (e.g. ioBroker.pi-agent, or
 * the MCP server with `send_to`) and for script authors. Keep it in sync with `onMessage` in main.ts and the docs.
 */

/**
 * The commands `onMessage` answers; `write`: the command has an effect beyond returning information; `standard`:
 * the command follows the shared catalog of camera commands (HELP.md of ioBroker.assistant)
 */
export const COMMANDS: { command: string; write: boolean; standard?: string }[] = [
    { command: 'help', write: false },
    { command: 'frigate:getCameras', write: false },
    { command: 'getCameras', write: false, standard: 'camera.getCameras' },
    { command: 'snapshot', write: false, standard: 'camera.snapshot' },
    { command: 'frigate:getEventPicture', write: false },
    { command: 'getStreamUrl', write: false, standard: 'camera.getStreamUrl' },
    { command: 'getEvents', write: false, standard: 'camera.getEvents' },
    { command: 'getEventImage', write: false, standard: 'camera.getEventImage' },
    { command: 'pauseNotifications', write: true, standard: 'camera.pauseNotifications' },
    { command: 'frigate:getWebUrl', write: false },
    { command: 'restartContainer', write: true },
    { command: 'recreateContainer', write: true },
    { command: 'showLink', write: false },
    { command: 'readConfig', write: false },
];

export const HELP = `ioBroker.frigate: connects Frigate NVR (video surveillance with object detection) over MQTT and its
API. It reports per camera motion, the detected objects (person, car ...), their snapshots, events, reviews,
zones, recognized names, camera activity and statistics as states, switches detection, recording and
snapshots per camera, and gives the current picture of a camera. An agent can look at a camera, read what
was detected where and when, and switch these functions on the user's request.
getCameras, snapshot, getStreamUrl, getEvents, getEventImage and pauseNotifications are the commands of the shared
catalog of camera commands (standard camera.<command>): the same names, parameters and answers as in other camera
adapters. Their errors: {error, reason}; reason BAD_REQUEST (a parameter is missing or wrong), NOT_FOUND or
AMBIGUOUS with candidates (the camera names that fit), NOT_CONNECTED (no Frigate URL set, Frigate not reachable),
NOT_SUPPORTED. camera = the Frigate name, compared without case; an exact name wins over a part of a name.

Commands (sendTo frigate.0):
- getCameras: the cameras: {cameras: [{id, name}]}, both the Frigate name of the camera (e.g. "driveway").
- frigate:getCameras {ids?}: the cameras of this instance: [{value, label}], both the Frigate name of the camera
  (e.g. "driveway"). ids true: the cameras of all frigate instances, value = the device (e.g.
  "frigate.0.driveway"), label = the name, with the instance in brackets if there is more than one.
- snapshot {camera, time?, height?, quality?, bbox?, timestamp?, fileName?} (or just the camera name as a string):
  the current frame of a camera from Frigate: {data, contentType, file?}; data = the JPEG as base64 (no "data:"
  prefix). camera (string, required): the Frigate name (letters, digits, _ and -). time (ms since 1970 or ISO 8601
  text): the frame of that moment from the recordings instead of the current one, also when nothing was detected
  then; only height works with it; NOT_FOUND if Frigate has no recording of that time. height (pixels, default the
  size of the camera; the width follows). quality (JPEG quality 1-100, default of Frigate). bbox (boolean): Frigate
  draws the boxes of the detected objects. timestamp (boolean): Frigate draws the time. fileName (e.g.
  "agent/door.jpg") also stores the picture as a file and adds file: "frigate.0/agent/door.jpg" to the answer; a
  messenger sends it as iobfile://frigate.0/agent/door.jpg. The same fileName overwrites the old picture. A camera
  the adapter does not know is asked of Frigate under that name.
- getStreamUrl {camera, format?, hostname?}: the live stream of a camera through ioBroker.web (no Frigate login
  needed): {url, format: "mjpeg"}, e.g. http://192.168.1.5:8082/frigate.0/driveway/stream.mjpeg. Only format
  mjpeg (other formats: NOT_SUPPORTED), only with a web instance set in the settings (else NOT_SUPPORTED).
  hostname = the host name the browser uses for ioBroker (picks the matching address).
- getEvents {camera?, label?, name?, start?, end?, limit?}: the events, searched in Frigate: {events: [{id, camera,
  label, start, end?, score?, name?, hasImage?}]}, newest first; start, end in ms since 1970 (parameters also as
  ISO 8601 text) filter the start of the event, label e.g. person or car (without case), name = a recognized face
  or license plate (sub label of Frigate, without case), score 0-1, hasImage = getEventImage has a picture. limit
  default 20, at most 100. If Frigate does not answer: only the last events the adapter keeps (<cam>.history.json,
  events.history.json).
- getEventImage {id, height?, quality?, bbox?, timestamp?, crop?, fileName?} (or the id as a string): the snapshot
  Frigate stored for an event of getEvents: {data, contentType, file?}, the parameters as for snapshot, crop
  (boolean) cuts it to the object; NOT_FOUND if the event has none.
- frigate:getEventPicture {event, kind?, height?, quality?, bbox?, timestamp?, crop?}: a picture of an event of
  the history: {data, contentType} like snapshot. event (string, required): the id of the event, e.g. from
  <cam>.history.json. kind "snapshot" (default): the best picture of the event, height, quality, bbox and
  timestamp as for snapshot, crop (boolean) cuts it to the object; kind "thumbnail": the small picture of the
  list, no parameters. Errors: {error} (invalid event id, no such event or picture, Frigate not reachable).
- pauseNotifications {camera?, seconds}: no notifications of this adapter (messages to Telegram etc.) for one
  camera or, without camera, for all, for that time (rounded up to minutes); seconds 0 ends the pause:
  {ok: true, until} (ms since 1970). The notifications of Frigate itself are not touched.
- frigate:getWebUrl {hostname?}: where ioBroker.web serves the cameras: {url, route, reason?}, e.g. url
  "http://192.168.1.5:8082", route "frigate.0/"; <url>/<route><camera>/snapshot.jpg is the current picture,
  <url>/<route><camera>/stream.mjpeg the live stream and <url>/<route><camera>/events/<id>/clip.mp4 the clip of
  an event. url "" with reason disabled, noInstance, noAddress or error.
  hostname = the host name the browser uses for ioBroker (picks the matching address).
- restartContainer: restarts the Frigate Docker container (only if the adapter runs Frigate in Docker):
  {result} or {error}. recreateContainer: deletes the container and restarts the instance, which creates it
  again: {result} or {error}.
- help: this text and the list of commands with their write flag (and standard for the commands of the catalog).
- showLink, readConfig: for the settings, not for agents.

States (frigate.0.*), <cam> = the Frigate name of a camera, <zone> = a zone of Frigate:
- available: "online" / "offline" (Frigate).
- <cam>.motion (true while there is motion), <cam>.<label> (number of objects of that label now, e.g.
  <cam>.person, <cam>.car), <cam>.<label>_snapshot (the last picture of that label, "data:image/jpeg;base64,..."),
  <cam>.review_status (NONE, DETECTION, ALERT), <cam>.status_detect / status_record / status_audio (health).
- events.type (new, update, end) and events.before.* / events.after.*: the last event (after.camera, after.label,
  after.sub_label, after.top_score, after.start_time, after.end_time (seconds since 1970), after.current_zones,
  after.has_snapshot, after.has_clip). events.history.json: the last events of all cameras
  as JSON (id, camera, label, sub_label, start_time, end_time, zones, websnap, webclip, thumbnail); the same
  numbered in events.history.01.* and per camera in <cam>.history.01.*. websnap / webclip are URLs of Frigate.
- reviews.type, reviews.after.*: the last review item (camera, severity alert or detection, start_time,
  end_time, data.objects, data.zones). camera_activity.<cam>.*: the activity Frigate reports per camera.
- <zone>.<label> and <zone>.all (objects in the zone now), <zone>.active (anything in the zone),
  <zone>.<label>_active / _stationary, <zone>.total_objects, <zone>.sub_labels (names recognized there now).
- sub_labels.<name>: true while a running event carries this name (face or license plate recognized).
- tracked_objects.history: JSON of the last 10 updates of tracked objects (e.g. GenAI descriptions, faces).
- stats.*: Frigate statistics (stats.cameras.<cam>.camera_fps / detection_fps, stats.service.version,
  stats.service.storage.<mount>.used / free in MB, stats.detectors.<name>.inference_speed in ms).
- Writable (ack false): <cam>.<feature>_state for detect, recordings, snapshots, audio, motion, enabled,
  birdseye, improve_contrast, ptz_autotracker, review_alerts, review_detections, object_descriptions,
  review_descriptions (true = ON, false = OFF), <cam>.birdseye_mode_state (objects, continuous, motion),
  <cam>.motion_threshold_state, <cam>.motion_contour_area_state (numbers): the adapter sends them to Frigate;
  <cam>.remote.ptz (e.g. preset_<name>, MOVE_LEFT, MOVE_RIGHT, MOVE_UP, MOVE_DOWN, ZOOM_IN, ZOOM_OUT, STOP),
  <cam>.remote.createEvent (a label: creates a manual event, body from <cam>.remote.createEventBody),
  <cam>.remote.motionThreshold, motionContourArea, birdseyeMode, improveContrast,
  <cam>.remote.pauseNotificationsForTime / remote.pauseNotificationsForTime (minutes: pause the notifications
  of the adapter for a camera / for all), notifications.enabled and notifications.suspend (minutes): the
  notifications of Frigate itself; remote.restart (true restarts Frigate).
  A _state value exists only after Frigate reported it.

How to send a picture to the user: base64 is too long to pass on, so give snapshot or getEventImage a fileName and
send the file with the messenger, e.g. telegram.0 send {text: "iobfile://frigate.0/agent/picture.jpg", chatId,
caption: "Driveway, 18:42"}. Wait for the answer with file before sending it.

Pictures of a moment ("send me the photo of how I came home"):
1. Find the time: the state that says when the person came (a presence state that turned true: its history or
   lastArrival, a door contact, a lock). Presence by WLAN or router is often some minutes late.
2. getEvents {label: "person", start: 10 minutes before, end: 5 minutes after}, with name if faces are recognized.
   Take the event with hasImage nearest to the time, on the camera of the entrance if there is one, and send its
   getEventImage.
3. No event: snapshot {camera, time, fileName} of the entrance camera at that time or a little before. Say that it
   is a frame of the recording and that nobody was detected, so the person may not be on it.

How to talk to the user:
- Name cameras and zones by their names as the user does ("driveway"), times in local time.
- Look at a snapshot and say what it shows: people, vehicles, animals, an open door or gate, packages, light and
  weather; say when it is too dark or blurred to tell. Get a new one for a question about now.
- Use height 720 or less: the whole JPEG comes back as base64 in the answer.
- Pictures of cameras are private: do not send them to other people (messenger, e-mail) or to another adapter
  unless the user asked for exactly that.
- Switching detection, recordings, snapshots or notifications off (also pauseNotifications), PTZ moves, creating
  events, restarting Frigate (remote.restart, restartContainer) and recreateContainer: only on the user's explicit
  request; ask before turning off recording or detection of a camera.`;
