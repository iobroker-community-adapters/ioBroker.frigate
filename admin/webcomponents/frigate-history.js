import{useEffect as e,useRef as t,useState as n,createRoot as r,Fragment as i,jsx as a,jsxs as o}from"../../../lib/esm/react-19.js";var s=`iob-dialog-close`;function c(e){return!!e.form}var l=[`header`,`staticText`,`divider`];function u(e,t){return e==null?``:typeof e==`object`?e[t]||e.en||Object.values(e).find(e=>!!e)||``:String(e)}function d(e){let t={};for(let[n,r]of Object.entries(e.items||{}))r&&!l.includes(r.type)&&(t[n]=r.type);return t}function f(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?e.toString():JSON.stringify(e)}function p(e,t){if(t!=null)switch(e){case`number`:case`slider`:{if(typeof t==`number`)return Number.isFinite(t)?t:void 0;let e=f(t).trim().replace(`,`,`.`);if(!e)return;let n=Number(e);return Number.isFinite(n)?n:void 0}case`checkbox`:return t===!0||t===`true`||t===1||t===`1`;default:return f(t)}}function m(e,t){let n={};for(let[r,i]of Object.entries(e)){let e=p(i,t[r]);e!==void 0&&(n[r]=e)}return n}var h=`"Roboto", "Helvetica", "Arial", sans-serif`,g=Object.freeze({type:`light`,primary:`#3399CC`,primaryContrast:`#FFFFFF`,secondary:`#164477`,secondaryContrast:`#FFFFFF`,background:`#FFFFFF`,paper:`#FFFFFF`,text:`rgba(0, 0, 0, 0.87)`,textSecondary:`rgba(0, 0, 0, 0.6)`,divider:`rgba(0, 0, 0, 0.12)`,error:`#D32F2F`,warning:`#ED6C02`,info:`#0288D1`,success:`#2E7D32`,fontFamily:h,fontSize:14,borderRadius:4}),_=Object.freeze({type:`dark`,primary:`#4DABF5`,primaryContrast:`rgba(0, 0, 0, 0.87)`,secondary:`#436A93`,secondaryContrast:`#FFFFFF`,background:`#121212`,paper:`#121212`,text:`#FFFFFF`,textSecondary:`rgba(255, 255, 255, 0.7)`,divider:`rgba(255, 255, 255, 0.12)`,error:`#F44336`,warning:`#FFA726`,info:`#29B6F6`,success:`#66BB6A`,fontFamily:h,fontSize:14,borderRadius:4}),v=[`primary`,`primaryContrast`,`secondary`,`secondaryContrast`,`background`,`paper`,`text`,`textSecondary`,`divider`,`error`,`warning`,`info`,`success`,`fontFamily`],y=[`fontSize`,`borderRadius`];function b(e){return{...e===`dark`?_:g}}function x(e){if(!e||typeof e!=`object`)return b(typeof e==`string`?e:`light`);let t=e,n=b(typeof t.type==`string`?t.type:`light`);for(let e of v){let r=t[e];typeof r==`string`&&r.trim()&&(n[e]=r.trim())}for(let e of y){let r=t[e],i=typeof r==`string`?parseFloat(r):r;typeof i==`number`&&Number.isFinite(i)&&i>=0&&(n[e]=i)}return n}function S(e,t){return e.type===t.type&&v.every(n=>e[n]===t[n])&&y.every(n=>e[n]===t[n])}function C(e){return`--iob-${e.replace(/[A-Z]/g,e=>`-${e.toLowerCase()}`)}`}function w(e){let t={};for(let n of v)t[C(n)]=e[n];for(let n of y)t[C(n)]=`${e[n]}px`;return t[`color-scheme`]=e.type,t}var T={ok:{en:`OK`,"zh-cn":`确定`},cancel:{en:`Cancel`,de:`Abbrechen`,ru:`Отмена`,pt:`Cancelar`,nl:`Annuleren`,fr:`Annuler`,it:`Annulla`,es:`Cancelar`,pl:`Anuluj`,uk:`Скасувати`,"zh-cn":`取消`},close:{en:`Close`,de:`Schließen`,ru:`Закрыть`,pt:`Fechar`,nl:`Sluiten`,fr:`Fermer`,it:`Chiudi`,es:`Cerrar`,pl:`Zamknij`,uk:`Закрити`,"zh-cn":`关闭`}},ee=`
dialog {
    box-sizing: border-box;
    width: 480px;
    max-width: calc(100vw - 32px);
    max-height: calc(100vh - 32px);
    padding: 0;
    border: 0;
    border-radius: calc(var(--iob-border-radius) * 2);
    background: var(--iob-paper);
    color: var(--iob-text);
    font-family: var(--iob-font-family);
    font-size: var(--iob-font-size);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}
/* as the dialogs of MUI: a dark paper gets lighter the higher it lies */
dialog.dark { background-image: linear-gradient(rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.16)); }
dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
dialog:focus { outline: none; }
form { display: flex; flex-direction: column; height: 100%; max-height: inherit; margin: 0; }
header { display: flex; align-items: center; gap: 8px; padding: 12px 8px 12px 16px; font-size: 1.15em; font-weight: 500; }
header span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.body { flex: 1; min-height: 0; padding: 0 16px 16px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
footer { display: flex; justify-content: flex-end; gap: 8px; padding: 0 16px 16px; }
button { font: inherit; padding: 6px 16px; border-radius: var(--iob-border-radius); border: 1px solid var(--iob-primary); background: transparent; color: var(--iob-primary); cursor: pointer; }
button.primary { background: var(--iob-primary); color: var(--iob-primary-contrast); }
button.close { border: 0; padding: 2px 8px; font-size: 1.4em; line-height: 1; color: var(--iob-text-secondary); }
label { display: flex; flex-direction: column; gap: 4px; }
label.check { flex-direction: row; align-items: center; gap: 8px; }
input, select, textarea { font: inherit; accent-color: var(--iob-primary); }
.help { color: var(--iob-text-secondary); font-size: 0.85em; }
h3 { margin: 4px 0 0; font-size: 1em; }
p { margin: 0; }
hr { width: 100%; border: 0; border-top: 1px solid var(--iob-divider); margin: 0; }
[hidden] { display: none !important; }
`;function E(e){if(!e)return null;try{let t=Function(`data`,`return (${e});`);return e=>{try{return!!t(e)}catch{return!1}}}catch{return null}}function D(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?String(e):``}function te(e){let{input:t,setting:n}=e;if(t)return t instanceof HTMLInputElement&&t.type===`checkbox`?t.checked:t instanceof HTMLSelectElement?n.options?.[t.selectedIndex]?.value:t.value}function ne(e,t,n,r,i){let a={name:t,setting:n,box:e.createElement(`div`),hidden:E(n.hidden),disabled:E(n.disabled)},o=u(n.label,i);switch(n.type){case`header`:return a.box=e.createElement(`h3`),a.box.textContent=u(n.text,i)||o,a;case`staticText`:return a.box=e.createElement(`p`),a.box.textContent=u(n.text,i)||o,a;case`divider`:return a.box=e.createElement(`hr`),a}let s=e.createElement(`label`);a.box=s;let c=e.createElement(`span`);if(c.textContent=o||t,n.type===`checkbox`){let t=e.createElement(`input`);t.type=`checkbox`,t.checked=r===!0||r===`true`,s.className=`check`,s.append(t,c),a.input=t}else if(n.type===`select`){let t=e.createElement(`select`);for(let r of n.options||[]){let n=e.createElement(`option`);n.textContent=u(r.label,i),t.append(n)}let o=(n.options||[]).findIndex(e=>String(e.value)===D(r));t.selectedIndex=o===-1?0:o,s.append(c,t),a.input=t}else if(n.type===`text`&&(n.minRows||1)>1){let t=e.createElement(`textarea`);t.rows=n.minRows||2,t.value=D(r),s.append(c,t),a.input=t}else{let t=e.createElement(`input`),i=D(r);switch(n.type){case`number`:case`slider`:t.type=n.type===`slider`?`range`:`number`,n.min!==void 0&&(t.min=String(n.min)),n.max!==void 0&&(t.max=String(n.max)),t.step=n.step===void 0?`any`:String(n.step);break;case`password`:t.type=`password`;break;case`color`:t.type=!i||/^#[0-9a-f]{6}$/i.test(i)?`color`:`text`;break;default:t.type=`text`}if(t.value=i,t.type===`range`){let n=e.createElement(`output`);n.textContent=t.value,t.addEventListener(`input`,()=>n.textContent=t.value),c.append(`: `,n)}s.append(c,t),a.input=t}if(n.help){let t=e.createElement(`span`);t.className=`help`,t.textContent=u(n.help,i),s.append(t)}return a}function re(e,t={}){let n=t.lang||`en`,r=document,i=e=>T[e][n]||T[e].en||e,a=r.createElement(`div`);a.setAttribute(`data-iob-dialog`,``);let o=a.attachShadow({mode:`open`}),l=r.createElement(`style`);l.textContent=ee;let f=r.createElement(`dialog`),p=x(t.theme);f.className=p.type===`dark`?`dark`:``;for(let[e,t]of Object.entries(w(p)))f.style.setProperty(e,t);e.width&&(f.style.width=`${e.width}px`),e.height&&(f.style.height=`${e.height}px`);let h=r.createElement(`form`),g=r.createElement(`header`),_=r.createElement(`span`);_.textContent=u(e.title,n);let v=r.createElement(`button`);v.type=`button`,v.className=`close`,v.title=i(`close`),v.setAttribute(`aria-label`,i(`close`)),v.textContent=`×`,g.append(_,v);let y=r.createElement(`div`);return y.className=`body`,h.append(g,y),f.append(h),o.append(l,f),new Promise(t=>{let l=!1,p=e=>{l||(l=!0,f.open&&f.close(),a.remove(),t(e))};if(v.addEventListener(`click`,()=>p(null)),f.addEventListener(`close`,()=>p(null)),h.addEventListener(`submit`,e=>e.preventDefault()),c(e)){let t={},a=[];for(let[t,i]of Object.entries(e.form.items||{})){let o=e.data?.[t]??i.default,s=ne(r,t,i,o,n);a.push(s),y.append(s.box)}let o=()=>{for(let e of a)e.input&&(t[e.name]=te(e));return t},s=()=>{let e=o();for(let t of a)t.box.hidden=t.hidden?t.hidden(e):!1,t.input&&(t.input.disabled=t.disabled?t.disabled(e):!1)};h.addEventListener(`input`,s),h.addEventListener(`change`,s),s();let c=a.find(e=>e.input&&!e.box.hidden&&!e.input.disabled);c?.input&&(c.input.autofocus=!0);let l=r.createElement(`footer`),f=r.createElement(`button`);f.type=`button`,f.textContent=u(e.cancel,n)||i(`cancel`),f.addEventListener(`click`,()=>p(null));let g=r.createElement(`button`);g.type=`submit`,g.className=`primary`,g.textContent=u(e.ok,n)||i(`ok`),l.append(f,g),h.append(l),h.addEventListener(`submit`,()=>p(m(d(e.form),o())))}else y.append(e.element),f.addEventListener(s,e=>p(e.detail??null));r.body.append(a),f.showModal(),o.activeElement&&o.activeElement!==v||(f.tabIndex=-1,f.focus())})}function O(e){return[...new Set(e.filter(e=>typeof e==`string`&&!!e))]}var ie=[`socket`,`dialogs`,`theme`,`editMode`,`autoHeight`,`settings`,`value`],ae=class extends HTMLElement{states={};objects={};#e=null;#t={};#n=x(`light`);#r=!1;#i=!1;#a=null;#o=void 0;#s=null;#c=!1;#l=(e,t)=>{this.#s?.states.includes(e)&&(this.states[e]=t||null,this.#y())};#u=(e,t)=>{this.#s?.objects.includes(e)&&(this.objects[e]=t||null,this.#p())};get socket(){return this.#e}set socket(e){this.#e=e||null,this.#p()}get settings(){return this.#t}set settings(e){this.#t=e||{},this.#p()}get theme(){return this.#n}set theme(e){let t=x(e);S(t,this.#n)||(this.#n=t,this.#d(),this.#y())}get editMode(){return this.#r}set editMode(e){let t=!!e;t!==this.#r&&(this.#r=t,this.#y())}get autoHeight(){return this.#i}set autoHeight(e){let t=!!e;t!==this.#i&&(this.#i=t,this.#f(),this.#y())}get dialogs(){return this.#a}set dialogs(e){this.#a=e||null}get value(){return this.#o}set value(e){e!==this.#o&&(this.#o=e,this.#y())}connectedCallback(){for(let e of ie)if(Object.prototype.hasOwnProperty.call(this,e)){let t=this[e];delete this[e],this[e]=t}this.#d(),this.#f(),this.#p()}disconnectedCallback(){this.#v()}getStateIds(e){return[]}getObjectIds(e){return[]}get systemLang(){return this.#e?.systemLang||`en`}text(e){return u(e,this.systemLang)}setState(e,t){return this.#e&&!this.#r?this.#e.setState(e,t):Promise.resolve()}changeValue(e){return this.#r||this.emit(`iob-change`,e)?!1:(this.value=e,!0)}emit(e,t){return this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0,cancelable:!0}))}async openDialog(e){if(this.#r)return null;let t=this.#a?await this.#a.open(e):await re(e,{lang:this.systemLang,theme:this.#n});return c(e)?t&&typeof t==`object`?m(d(e.form),t):null:t??null}#d(){for(let[e,t]of Object.entries(w(this.#n)))this.style.setProperty(e,t)}#f(){this.toggleAttribute(`auto-height`,this.#i)}#p(){if(!this.isConnected)return;let e=this.#e,t=e?O(this.getStateIds(this.#t)):[],n=e?O(this.getObjectIds(this.#t)):[];this.#s&&this.#s.socket!==e&&this.#v();let r=this.#s?.states||[],i=this.#s?.objects||[],a=r.filter(e=>!t.includes(e)),o=i.filter(e=>!n.includes(e)),s=t.filter(e=>!r.includes(e)),c=n.filter(e=>!i.includes(e));e&&a.length&&e.unsubscribeState(a,this.#l),e&&o.length&&this.#_(e,o);for(let e of a)delete this.states[e];for(let e of[...a,...o])!t.includes(e)&&!n.includes(e)&&delete this.objects[e];this.#s=e&&(t.length||n.length)?{socket:e,states:t,objects:n}:null,e&&s.length&&this.#h(e,s),e&&c.length&&this.#g(e,c),this.#y()}#m(e,t,n){return this.#s?.socket===e&&this.#s[t].includes(n)}#h(e,t){e.subscribeState(t,this.#l).catch(e=>console.warn(`<${this.localName}>: cannot subscribe ${t.join(`, `)}: ${e}`));for(let n of t)e.getState(n).then(t=>{this.#m(e,`states`,n)&&this.states[n]===void 0&&(this.states[n]=t||null,this.#y())}).catch(()=>{}),e.getObject(n).then(t=>{this.#m(e,`states`,n)&&!this.#m(e,`objects`,n)&&(this.objects[n]=t||null,this.#y())}).catch(()=>{})}#g(e,t){e.subscribeObject(t,this.#u).catch(e=>console.warn(`<${this.localName}>: cannot subscribe the objects ${t.join(`, `)}: ${e}`));for(let n of t)e.getObject(n).then(t=>{this.#m(e,`objects`,n)&&(this.objects[n]=t||null,this.#p())}).catch(()=>{})}#_(e,t){e.unsubscribeObject(t,this.#u).catch(()=>{})}#v(){if(this.#s){let{socket:e,states:t,objects:n}=this.#s;t.length&&e.unsubscribeState(t,this.#l),n.length&&this.#_(e,n),this.#s=null}this.states={},this.objects={}}#y(){this.#c||(this.#c=!0,queueMicrotask(()=>{this.#c=!1,this.isConnected&&this.render()}))}},oe=[`stats`,`events`,`info`,`remote`,`notification`,`zones`,`sub_labels`];function k(e){if(!e)return null;let t=e.split(`.`);if(t[0]!==`frigate`||t.length<3)return null;let n=t[1],r=t[2];return!r||oe.includes(r)?null:{instanceId:n,name:r,instance:`frigate.${n}`}}function se(){return typeof window<`u`&&/(^|\.)iobroker\.(pro|net)$/i.test(window.location.hostname)}function ce(e,t=`image/jpeg`){return`data:${t};base64,${e}`}function le(e,t,n,r,i){let a=(e||``).replace(/\/+$/,``),o=(t||`${n.instance}/`).replace(/^\/+/,``).replace(/\/*$/,`/`),s=new URLSearchParams;for(let[e,t]of Object.entries(i||{}))t!==void 0&&t!==``&&t!==0&&s.append(e,String(t));let c=s.toString();return`${a}/${o}${n.name}/${r}${c?`?${c}`:``}`}var ue=[`auto`,`bottom`,`right`];function de(e){return Math.min(50,Math.max(1,Math.round(Number(e.maxEvents))||10))}function et(e){return(e.labels||``).split(/[,;\s]+/).map(e=>e.trim().toLowerCase()).filter(Boolean)}function tt(e){return ue.find(t=>t===e.position)||`auto`}function A(e,t){if(t)return 720;let n=parseInt(e.height||``,10);return n>0?n:480}function j(e){return Math.min(30,Math.max(1,Math.round(Number(e.fps))||5))}var M=3e3,N=1e4,P={en:{frigate_no_camera:`No camera selected`,frigate_loading:`Loading…`,frigate_event_inProgress:`In progress`,frigate_event_newer:`Newer event`,frigate_event_older:`Older event`,frigate_events:`Events`,frigate_live:`Live`,frigate_stream_needs_web:`Stream not reachable. Enter the web instance in the settings.`,frigate_web_disabled:`Camera proxy is switched off. Pick a web instance under "Camera proxy" in the frigate instance settings.`,frigate_web_error:`The address of the web instance could not be worked out. See the adapter log for details.`,frigate_web_noAddress:`The host of the web instance has no reachable address. Please enter the web instance manually.`,frigate_web_noInstance:`No running web instance. The live view needs the web adapter - otherwise use the snapshot widget.`},de:{frigate_no_camera:`Keine Kamera ausgewählt`,frigate_loading:`Wird geladen…`,frigate_event_inProgress:`Läuft`,frigate_event_newer:`Neueres Ereignis`,frigate_event_older:`Älteres Ereignis`,frigate_events:`Ereignisse`,frigate_live:`Live`,frigate_stream_needs_web:`Stream nicht erreichbar. Web-Instanz in den Einstellungen eintragen.`,frigate_web_disabled:`Kamera-Proxy ist ausgeschaltet. In den Einstellungen der frigate-Instanz unter „Kamera-Proxy“ eine web-Instanz wählen.`,frigate_web_error:`Adresse der web-Instanz konnte nicht ermittelt werden. Details im Adapter-Log.`,frigate_web_noAddress:`Host der web-Instanz hat keine erreichbare Adresse. Web-Instanz bitte manuell eintragen.`,frigate_web_noInstance:`Keine laufende web-Instanz. Live-Bild braucht den web-Adapter — sonst das Standbild-Widget nutzen.`},ru:{frigate_no_camera:`Камера не выбрана`,frigate_loading:`Загрузка…`,frigate_event_inProgress:`Идёт`,frigate_event_newer:`Более новое событие`,frigate_event_older:`Более старое событие`,frigate_events:`События`,frigate_live:`Прямой эфир`,frigate_stream_needs_web:`Поток недоступен. Укажите экземпляр web в настройках.`,frigate_web_disabled:`Прокси камер выключен. Выберите экземпляр web в разделе «Прокси камер» в настройках экземпляра frigate.`,frigate_web_error:`Не удалось определить адрес экземпляра web. Подробности в логе адаптера.`,frigate_web_noAddress:`У хоста экземпляра web нет доступного адреса. Укажите экземпляр web вручную.`,frigate_web_noInstance:`Нет запущенного экземпляра web. Живое изображение требует адаптер web - иначе используйте виджет снимка.`},pt:{frigate_no_camera:`Nenhuma câmera selecionada`,frigate_loading:`A carregar…`,frigate_event_inProgress:`Em curso`,frigate_event_newer:`Evento mais recente`,frigate_event_older:`Evento mais antigo`,frigate_events:`Eventos`,frigate_live:`Ao vivo`,frigate_stream_needs_web:`Fluxo inacessível. Indique a instância web nas definições.`,frigate_web_disabled:`O proxy de câmeras está desligado. Escolha uma instância web em «Proxy de câmeras» nas definições da instância frigate.`,frigate_web_error:`Não foi possível deduzir o endereço da instância web. Detalhes no registo do adaptador.`,frigate_web_noAddress:`O host da instância web não tem um endereço alcançável. Introduza a instância web manualmente.`,frigate_web_noInstance:`Nenhuma instância web em execução. A vista ao vivo precisa do adaptador web - caso contrário, use o widget de instantâneo.`},nl:{frigate_no_camera:`Geen camera geselecteerd`,frigate_loading:`Laden…`,frigate_event_inProgress:`Bezig`,frigate_event_newer:`Nieuwere gebeurtenis`,frigate_event_older:`Oudere gebeurtenis`,frigate_events:`Gebeurtenissen`,frigate_live:`Live`,frigate_stream_needs_web:`Stream niet bereikbaar. Vul de web-instantie in bij de instellingen.`,frigate_web_disabled:`Cameraproxy staat uit. Kies een web-instantie onder „Cameraproxy” in de instellingen van de frigate-instantie.`,frigate_web_error:`Het adres van de web-instantie kon niet worden bepaald. Details in het adapterlogboek.`,frigate_web_noAddress:`De host van de web-instantie heeft geen bereikbaar adres. Voer de web-instantie handmatig in.`,frigate_web_noInstance:`Geen draaiende web-instantie. Live beeld heeft de web-adapter nodig - gebruik anders het momentopname-widget.`},fr:{frigate_no_camera:`Aucune caméra sélectionnée`,frigate_loading:`Chargement…`,frigate_event_inProgress:`En cours`,frigate_event_newer:`Événement plus récent`,frigate_event_older:`Événement plus ancien`,frigate_events:`Événements`,frigate_live:`En direct`,frigate_stream_needs_web:`Flux inaccessible. Indiquez l'instance web dans les paramètres.`,frigate_web_disabled:`Le proxy de caméras est désactivé. Choisissez une instance web sous « Proxy de caméras » dans les réglages de l'instance frigate.`,frigate_web_error:`L'adresse de l'instance web n'a pas pu être déterminée. Détails dans le journal de l'adaptateur.`,frigate_web_noAddress:`L'hôte de l'instance web n'a pas d'adresse joignable. Veuillez saisir l'instance web manuellement.`,frigate_web_noInstance:`Aucune instance web en cours d'exécution. La vue en direct nécessite l'adaptateur web - sinon, utilisez le widget instantané.`},it:{frigate_no_camera:`Nessuna telecamera selezionata`,frigate_loading:`Caricamento…`,frigate_event_inProgress:`In corso`,frigate_event_newer:`Evento più recente`,frigate_event_older:`Evento più vecchio`,frigate_events:`Eventi`,frigate_live:`Dal vivo`,frigate_stream_needs_web:`Flusso non raggiungibile. Inserisci l'istanza web nelle impostazioni.`,frigate_web_disabled:`Il proxy telecamere è disattivato. Scegli un'istanza web sotto «Proxy telecamere» nelle impostazioni dell'istanza frigate.`,frigate_web_error:`Impossibile ricavare l'indirizzo dell'istanza web. Dettagli nel log dell'adattatore.`,frigate_web_noAddress:`L'host dell'istanza web non ha un indirizzo raggiungibile. Inserisci l'istanza web manualmente.`,frigate_web_noInstance:`Nessuna istanza web in esecuzione. La vista dal vivo richiede l'adattatore web - altrimenti usa il widget istantanea.`},es:{frigate_no_camera:`Ninguna cámara seleccionada`,frigate_loading:`Cargando…`,frigate_event_inProgress:`En curso`,frigate_event_newer:`Evento más reciente`,frigate_event_older:`Evento más antiguo`,frigate_events:`Eventos`,frigate_live:`En directo`,frigate_stream_needs_web:`Flujo inaccesible. Indique la instancia web en los ajustes.`,frigate_web_disabled:`El proxy de cámaras está desactivado. Elija una instancia web en «Proxy de cámaras» en los ajustes de la instancia frigate.`,frigate_web_error:`No se pudo deducir la dirección de la instancia web. Consulte el registro del adaptador.`,frigate_web_noAddress:`El host de la instancia web no tiene una dirección alcanzable. Introduzca la instancia web manualmente.`,frigate_web_noInstance:`No hay ninguna instancia web en ejecución. La vista en vivo necesita el adaptador web; si no, use el widget de instantánea.`},pl:{frigate_no_camera:`Nie wybrano kamery`,frigate_loading:`Ładowanie…`,frigate_event_inProgress:`W toku`,frigate_event_newer:`Nowsze zdarzenie`,frigate_event_older:`Starsze zdarzenie`,frigate_events:`Zdarzenia`,frigate_live:`Na żywo`,frigate_stream_needs_web:`Strumień niedostępny. Podaj instancję web w ustawieniach.`,frigate_web_disabled:`Proxy kamer jest wyłączone. Wybierz instancję web w sekcji „Proxy kamer” w ustawieniach instancji frigate.`,frigate_web_error:`Nie udało się ustalić adresu instancji web. Szczegóły w logu adaptera.`,frigate_web_noAddress:`Host instancji web nie ma osiągalnego adresu. Wprowadź instancję web ręcznie.`,frigate_web_noInstance:`Brak działającej instancji web. Podgląd na żywo wymaga adaptera web - w przeciwnym razie użyj widżetu zdjęcia.`},uk:{frigate_no_camera:`Камеру не вибрано`,frigate_loading:`Завантаження…`,frigate_event_inProgress:`Триває`,frigate_event_newer:`Новіша подія`,frigate_event_older:`Старіша подія`,frigate_events:`Події`,frigate_live:`Наживо`,frigate_stream_needs_web:`Потік недоступний. Вкажіть екземпляр web у налаштуваннях.`,frigate_web_disabled:`Проксі камер вимкнено. Оберіть екземпляр web у розділі «Проксі камер» у налаштуваннях екземпляра frigate.`,frigate_web_error:`Не вдалося визначити адресу екземпляра web. Подробиці в лозі адаптера.`,frigate_web_noAddress:`Хост екземпляра web не має доступної адреси. Вкажіть екземпляр web вручну.`,frigate_web_noInstance:`Немає запущеного екземпляра web. Живе зображення потребує адаптер web - інакше скористайтеся віджетом знімка.`},"zh-cn":{frigate_no_camera:`未选择摄像机`,frigate_loading:`加载中…`,frigate_event_inProgress:`进行中`,frigate_event_newer:`较新的事件`,frigate_event_older:`较早的事件`,frigate_events:`事件`,frigate_live:`实时`,frigate_stream_needs_web:`无法访问视频流。请在设置中填写 web 实例。`,frigate_web_disabled:`摄像机代理已关闭。请在 frigate 实例设置的“摄像机代理”中选择一个 web 实例。`,frigate_web_error:`无法推算 web 实例的地址。详情见适配器日志。`,frigate_web_noAddress:`web 实例所在主机没有可达地址。请手动填写 web 实例。`,frigate_web_noInstance:`没有正在运行的 web 实例。实时画面需要 web 适配器，否则请使用快照小部件。`}},F={notCamera:`Not a camera of Frigate`,enlarge:`Enlarge`,noEvents:`No events yet`,noHistory:`No event history`,openHistory:`Show the camera and its events`},nt={en:F,de:{notCamera:`Keine Kamera von Frigate`,enlarge:`Vergrößern`,noEvents:`Noch keine Ereignisse`,noHistory:`Kein Ereignisverlauf`,openHistory:`Kamera und Ereignisse anzeigen`},ru:{notCamera:`Это не камера Frigate`,enlarge:`Увеличить`,noEvents:`Событий пока нет`,noHistory:`Нет истории событий`,openHistory:`Показать камеру и её события`},pt:{notCamera:`Não é uma câmera do Frigate`,enlarge:`Ampliar`,noEvents:`Ainda sem eventos`,noHistory:`Sem histórico de eventos`,openHistory:`Mostrar a câmera e os seus eventos`},nl:{notCamera:`Geen camera van Frigate`,enlarge:`Vergroten`,noEvents:`Nog geen gebeurtenissen`,noHistory:`Geen gebeurtenisgeschiedenis`,openHistory:`De camera en de gebeurtenissen tonen`},fr:{notCamera:`Ce n'est pas une caméra de Frigate`,enlarge:`Agrandir`,noEvents:`Aucun événement pour l'instant`,noHistory:`Pas d'historique des événements`,openHistory:`Afficher la caméra et ses événements`},it:{notCamera:`Non è una telecamera di Frigate`,enlarge:`Ingrandisci`,noEvents:`Ancora nessun evento`,noHistory:`Nessuna cronologia eventi`,openHistory:`Mostra la telecamera e i suoi eventi`},es:{notCamera:`No es una cámara de Frigate`,enlarge:`Ampliar`,noEvents:`Aún no hay eventos`,noHistory:`Sin historial de eventos`,openHistory:`Mostrar la cámara y sus eventos`},pl:{notCamera:`To nie jest kamera Frigate`,enlarge:`Powiększ`,noEvents:`Brak zdarzeń`,noHistory:`Brak historii zdarzeń`,openHistory:`Pokaż kamerę i jej zdarzenia`},uk:{notCamera:`Це не камера Frigate`,enlarge:`Збільшити`,noEvents:`Подій ще немає`,noHistory:`Немає історії подій`,openHistory:`Показати камеру та її події`},"zh-cn":{notCamera:`不是 Frigate 的摄像机`,enlarge:`放大`,noEvents:`暂无事件`,noHistory:`没有事件历史记录`,openHistory:`显示摄像机及其事件`}};function rt(e,t){return t in F?nt[e]?.[t]||F[t]:P[e]?.[t]||P.en?.[t]||t}var I=`
.picture {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    overflow: hidden;
}
.picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.stream {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}
.overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}
.spinner {
    box-sizing: border-box;
    width: clamp(16px, 14cqmin, 40px);
    height: clamp(16px, 14cqmin, 40px);
    border-radius: 50%;
    border: clamp(2px, 1.2cqmin, 4px) solid color-mix(in srgb, var(--iob-primary) 25%, transparent);
    border-top-color: var(--iob-primary);
    animation: spin 0.9s linear infinite;
}
@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
.hint {
    box-sizing: border-box;
    max-width: 100%;
    max-height: 100%;
    padding: 0.5em;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4em;
    text-align: center;
    overflow: hidden;
    overflow-wrap: anywhere;
    color: var(--iob-text-secondary);
    font-size: clamp(10px, 5cqmin, 15px);
    line-height: 1.35;
}
.hint.error {
    color: var(--iob-error);
}
.hint svg {
    flex: none;
    width: clamp(18px, 13cqmin, 40px);
    height: clamp(18px, 13cqmin, 40px);
    fill: currentColor;
    opacity: 0.6;
}
`,it=`
${I}
:host {
    display: block;
    width: 100%;
    height: 100%;
}
.mount {
    width: 100%;
    height: 100%;
    /* the size of the box does not depend on what is in it - no loop between measuring and laying out */
    container-type: size;
}
.tile {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: clamp(2px, 1.5cqmin, 6px);
    overflow: hidden;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}
.tile.clickable {
    cursor: pointer;
}
.tile.edit {
    pointer-events: none;
}
.tile:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
    border-radius: var(--iob-border-radius);
}
.tile > .picture {
    flex: 1;
    min-height: 0;
    border-radius: var(--iob-border-radius);
}
.tile > .picture.empty {
    background: color-mix(in srgb, currentColor 6%, transparent);
}
.label {
    flex: none;
    padding: 0 0.3em;
    font-size: clamp(10px, 5.5cqmin, 16px);
    font-weight: 700;
    line-height: 1.4;
    color: var(--iob-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
`,at=`
${I}
:host {
    display: block;
}
.full {
    width: 100%;
    display: flex;
    justify-content: center;
}
.full > .picture {
    width: 100%;
}
.full .stream {
    height: auto;
}
.full img {
    height: auto;
    /* the whole frame on the screen: what the dialog takes around the picture is about 140 px */
    max-height: calc(100vh - 140px);
}
/* a picture that is not there yet has no height: keep about the place of a 16:9 picture meanwhile */
.full > .picture.empty,
.full .stream.loading {
    min-height: min(50vh, 56vw);
}
.full .spinner {
    width: 40px;
    height: 40px;
    border-width: 4px;
}
.full .hint {
    font-size: 15px;
}
.full .hint svg {
    width: 40px;
    height: 40px;
}
`;function L(e){return`
${e} {
    flex-direction: row;
}
${e} > .events {
    flex-direction: column;
    width: clamp(64px, 24cqw, 180px);
    height: auto;
    overflow-x: hidden;
    overflow-y: auto;
}
${e} > .events > .event {
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
}
`}function R(){return`
.event {
    all: unset;
    box-sizing: border-box;
    position: relative;
    flex: none;
    height: 100%;
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 8%, transparent);
    color: var(--iob-text-secondary);
    -webkit-tap-highlight-color: transparent;
}
.event img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.2s;
}
.event > svg {
    width: 40%;
    height: 40%;
    fill: currentColor;
    opacity: 0.5;
}
.event > .spinner {
    width: var(--event-spinner);
    height: var(--event-spinner);
    border-width: 2px;
}
.event > svg.clip {
    position: absolute;
    top: 3px;
    left: 3px;
    width: var(--event-badge);
    height: var(--event-badge);
    fill: #fff;
    opacity: 0.9;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.8));
}
.event > .running {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--iob-error);
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
    animation: pulse 1.5s ease-in-out infinite;
}
@keyframes pulse {
    50% {
        opacity: 0.35;
    }
}
/* the name above the time: an older event has the date as well, which would squeeze the name beside it */
.event > .caption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    padding: 0.8em 0.35em 0.15em;
    font-size: var(--event-caption);
    line-height: 1.25;
    color: #fff;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.75));
    white-space: nowrap;
}
.caption > span {
    overflow: hidden;
    text-overflow: ellipsis;
}
.caption > .what {
    font-weight: 600;
}
.caption > .when {
    opacity: 0.9;
}
`}function ot(){return`
.history {
    --event-caption: clamp(8px, 3cqmin, 12px);
    --event-badge: clamp(10px, 4cqmin, 16px);
    --event-spinner: clamp(12px, 5cqmin, 22px);
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: clamp(3px, 1.5cqmin, 8px);
    overflow: hidden;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}
.history.clickable {
    cursor: pointer;
}
.history.edit {
    pointer-events: none;
}
.history:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
    border-radius: var(--iob-border-radius);
}
.history > .live {
    flex: 1;
    min-width: 0;
    min-height: 0;
}
.history > .events {
    flex: none;
    display: flex;
    gap: clamp(3px, 1.2cqmin, 6px);
    height: clamp(44px, 24cqh, 120px);
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}
.history > .events.empty {
    align-items: center;
    justify-content: center;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 6%, transparent);
}
${L(`.history.pos-right`)}
@container (min-aspect-ratio: 2 / 1) {
${L(`.history.pos-auto`)}
}
${R()}
.events > .spinner {
    width: clamp(14px, 6cqmin, 24px);
    height: clamp(14px, 6cqmin, 24px);
    border-width: 2px;
}
.note {
    padding: 0 0.5em;
    text-align: center;
    color: var(--iob-text-secondary);
    font-size: clamp(10px, 3.5cqmin, 14px);
}
`}var st=`
${I}
:host {
    display: block;
}
.full {
    width: 100%;
}
.viewer {
    --event-caption: 12px;
    --event-badge: 16px;
    --event-spinner: 22px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    outline: none;
}
/* the same place for the live picture, a clip and a snapshot: nothing jumps when another one is chosen */
.stage {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    /* the dialog around it, the line below it and the strip: about 330 px */
    max-height: calc(100vh - 330px);
    min-height: 180px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 6%, transparent);
}
.stage > .picture,
.stage > video,
.stage > img {
    width: 100%;
    height: 100%;
}
.stage img,
.stage video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #000;
}
.stage .spinner {
    width: 40px;
    height: 40px;
    border-width: 4px;
}
.stage .hint {
    font-size: 15px;
}
.stage .hint svg {
    width: 40px;
    height: 40px;
}
.meta {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
}
.nav {
    all: unset;
    box-sizing: border-box;
    flex: none;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: var(--iob-primary);
    cursor: pointer;
}
.nav:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 12%, transparent);
}
.nav:focus-visible {
    outline: 2px solid var(--iob-primary);
}
.nav:disabled {
    opacity: 0.3;
    cursor: default;
}
.nav svg {
    width: 28px;
    height: 28px;
    fill: currentColor;
}
.details {
    flex: 1;
    min-width: 0;
    text-align: center;
}
.details .what {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0 0.6em;
    font-size: 16px;
    font-weight: 700;
}
.score,
.running-text {
    font-weight: 400;
    color: var(--iob-text-secondary);
}
.running-text {
    color: var(--iob-error);
}
.info {
    font-size: 14px;
    color: var(--iob-text-secondary);
}
.description {
    margin-top: 6px;
    font-size: 14px;
    text-align: left;
    white-space: pre-wrap;
    max-height: 4.5em;
    overflow-y: auto;
}
.live-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--iob-error);
    animation: pulse 1.5s ease-in-out infinite;
}
.strip {
    flex: none;
    display: flex;
    gap: 8px;
    height: 104px;
    padding-bottom: 4px;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}
${R()}
.strip > .event {
    cursor: pointer;
}
.strip > .event:hover img {
    transform: scale(1.06);
}
.strip > .event:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
}
/* the chosen one: a frame above the picture */
.strip > .event.selected::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 3px solid var(--iob-primary);
    border-radius: inherit;
    pointer-events: none;
}
.strip > .event.live {
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: inherit;
}
.strip > .note {
    align-self: center;
    padding: 0 12px;
    color: var(--iob-text-secondary);
    font-size: 14px;
}
`,ct=`M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z`;function z(){return/* @__PURE__ */ a(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ a(`path`,{d:ct})})}function B(){return/* @__PURE__ */ a(`div`,{className:`overlay`,children:/* @__PURE__ */ a(`div`,{className:`spinner`})})}function lt({src:r,alt:i,onFail:s}){let c=t(null),l=t(s),[u,d]=n(!1);return e(()=>{l.current=s},[s]),e(()=>{if(u)return;let e=setTimeout(()=>l.current(`no frame within ${N} ms`),N);return()=>clearTimeout(e)},[u]),e(()=>{let e=c.current;return()=>e?.removeAttribute(`src`)},[]),/* @__PURE__ */ o(`div`,{className:`stream${u?``:` loading`}`,children:[/* @__PURE__ */ a(`img`,{ref:c,src:r,alt:i,onLoad:()=>d(!0),onError:()=>s(`cannot load it`)}),u?null:/* @__PURE__ */ a(B,{})]})}function V({view:e,alt:t}){let n=null;switch(e.kind){case`hint`:n=/* @__PURE__ */ o(`div`,{className:`hint${e.error?` error`:``}`,children:[/* @__PURE__ */ a(z,{}),/* @__PURE__ */ a(`span`,{children:e.text})]});break;case`loading`:n=/* @__PURE__ */ a(B,{});break;case`frame`:n=/* @__PURE__ */ a(`img`,{src:e.src,alt:t});break;case`stream`:n=/* @__PURE__ */ a(lt,{src:e.src,alt:t,onFail:e.onFail},e.id)}let r=e.kind!==`frame`&&e.kind!==`stream`;return/* @__PURE__ */ a(`div`,{className:`picture${r?` empty`:``}`,children:n})}function H({view:e,label:t,alt:n,editMode:r,onOpen:i,word:s}){let c=!r&&!!i,l=[`tile`];return c&&l.push(`clickable`),r&&l.push(`edit`),/* @__PURE__ */ o(`div`,{className:l.join(` `),role:c?`button`:void 0,tabIndex:c?0:void 0,title:c?s(`enlarge`):void 0,onClick:c?i:void 0,onKeyDown:c?e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),i())}:void 0,children:[/* @__PURE__ */ a(V,{view:e,alt:n}),t?/* @__PURE__ */ a(`div`,{className:`label`,children:t}):null]})}function U(e){return`${e.instance}.${e.name}`}var ut=class extends ae{#e;camera=null;#t=null;#n=null;constructor(){super();let e=this.attachShadow({mode:`open`}),t=document.createElement(`style`);t.textContent=it;let n=document.createElement(`div`);n.className=`mount`,e.append(t,n),this.#e=r(n)}get isRunning(){return!!this.#t}get dialogOpen(){return!!this.#n?.request.camera}word=e=>rt(this.systemLang,e);syncDelivery(){}onDialogToggled(){}getRestartKey(e){return``}getObjectIds(e){let t=k(e.camera);return t?[U(t)]:[]}disconnectedCallback(){super.disconnectedCallback(),this.#a(),this.#e.render(null),this.#n?.element.dispatchEvent(new CustomEvent(s,{detail:null,bubbles:!0,composed:!0}))}#r(){let e=this.settings;if(!e.camera)return this.word(`frigate_no_camera`);let t=k(e.camera),n=(t?this.objects[U(t)]:null)?.common?.name;return!t||typeof n==`string`&&n.startsWith(`Zone `)?this.word(`notCamera`):t}#i(e){let t=this.socket,n=e?`${U(e)}
${this.getRestartKey(this.settings)}`:``;this.#t&&(this.#t.key!==n||this.#t.socket!==t)&&this.#a(),this.camera=e,!this.#t&&e&&t&&this.isConnected&&(this.#t={key:n,socket:t},this.startCamera()),this.syncDelivery()}#a(){this.#t&&(this.#t=null,this.stopCamera()),this.syncDelivery()}getLabel(){return this.settings.name||this.camera?.name||``}openCamera=()=>{let e=this.camera;this.editMode||this.#n||!e||this.emit(`frigate-camera-click`,{instance:e.instance,camera:e.name})&&this.showDialog(this.getCameraDialog())};getCameraDialog(){return{title:this.getLabel(),draw:()=>/* @__PURE__ */ a(V,{view:this.getView(!0),alt:this.camera?.name||``}),camera:!0}}async showDialog(e){if(this.#n||this.editMode)return;let t=document.createElement(`div`),n=t.attachShadow({mode:`open`}),i=document.createElement(`style`),a=document.createElement(`div`);a.className=`full`,n.append(i,a);let o=r(a);this.#n={element:t,style:i,styles:``,root:o,request:e},e.camera&&this.onDialogToggled(),this.render();try{await this.openDialog({title:e.title,element:t,width:1200})}finally{this.#n=null,o.unmount(),e.camera&&this.onDialogToggled(),this.isConnected&&this.render()}}#o(){let e=this.#n;if(!e)return;for(let[t,n]of Object.entries(w(this.theme)))e.element.style.setProperty(t,n);let t=e.request.getStyles?.()??`

.picture {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    overflow: hidden;
}
.picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.stream {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}
.overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}
.spinner {
    box-sizing: border-box;
    width: clamp(16px, 14cqmin, 40px);
    height: clamp(16px, 14cqmin, 40px);
    border-radius: 50%;
    border: clamp(2px, 1.2cqmin, 4px) solid color-mix(in srgb, var(--iob-primary) 25%, transparent);
    border-top-color: var(--iob-primary);
    animation: spin 0.9s linear infinite;
}
@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
.hint {
    box-sizing: border-box;
    max-width: 100%;
    max-height: 100%;
    padding: 0.5em;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4em;
    text-align: center;
    overflow: hidden;
    overflow-wrap: anywhere;
    color: var(--iob-text-secondary);
    font-size: clamp(10px, 5cqmin, 15px);
    line-height: 1.35;
}
.hint.error {
    color: var(--iob-error);
}
.hint svg {
    flex: none;
    width: clamp(18px, 13cqmin, 40px);
    height: clamp(18px, 13cqmin, 40px);
    fill: currentColor;
    opacity: 0.6;
}

:host {
    display: block;
}
.full {
    width: 100%;
    display: flex;
    justify-content: center;
}
.full > .picture {
    width: 100%;
}
.full .stream {
    height: auto;
}
.full img {
    height: auto;
    /* the whole frame on the screen: what the dialog takes around the picture is about 140 px */
    max-height: calc(100vh - 140px);
}
/* a picture that is not there yet has no height: keep about the place of a 16:9 picture meanwhile */
.full > .picture.empty,
.full .stream.loading {
    min-height: min(50vh, 56vw);
}
.full .spinner {
    width: 40px;
    height: 40px;
    border-width: 4px;
}
.full .hint {
    font-size: 15px;
}
.full .hint svg {
    width: 40px;
    height: 40px;
}
`;e.styles!==t&&(e.styles=t,e.style.textContent=t),e.root.render(e.request.draw())}renderContent(e){return/* @__PURE__ */ a(H,{view:e,label:this.settings.showName===!1?``:this.getLabel(),alt:this.camera?.name||``,editMode:this.editMode,onOpen:this.camera?this.openCamera:null,word:this.word})}render(){let e=this.#r();this.#i(typeof e==`string`?null:e);let t=typeof e==`string`?{kind:`hint`,text:e}:this.getView(!1);this.#e.render(this.renderContent(t)),this.#o()}};function dt(e){if(typeof e!=`string`||!e)return[];let t;try{t=JSON.parse(e)}catch{return[]}return Array.isArray(t)?t.filter(e=>!!e&&typeof e==`object`&&typeof e.id==`string`&&typeof e.start_time==`number`):[]}function W(e){let t=e.sub_label;return Array.isArray(t)?typeof t[0]==`string`?t[0]:``:typeof t==`string`?t:``}function G(e){let t=(e.label||``).replace(/_/g,` `);return t.charAt(0).toUpperCase()+t.slice(1)}function K(e){let t=function(e){let t=e.data?.top_score??e.top_score??e.data?.score??e.score;return typeof t==`number`&&t>0?t:null}(e);return t===null?``:`${Math.round(t*100)} %`}var q=/* @__PURE__ */ new Map;function en(e,t){let n=`${e}|${JSON.stringify(t)}`,r=q.get(n);if(!r){try{r=new Intl.DateTimeFormat(e,t)}catch{r=new Intl.DateTimeFormat(`en`,t)}q.set(n,r)}return r}function J(e,t,n=!1){let r=/* @__PURE__ */ new Date(e*1e3),i=r.toDateString()===(/* @__PURE__ */ new Date()).toDateString(),a=n?{hour:`2-digit`,minute:`2-digit`,second:`2-digit`}:{hour:`2-digit`,minute:`2-digit`};return i&&!n?en(t,a).format(r):en(t,{...a,day:`2-digit`,month:`2-digit`,...n?{year:`numeric`}:{}}).format(r)}function tn(e){if(typeof e.end_time!=`number`)return``;let t=Math.max(0,Math.round(e.end_time-e.start_time));return t<60?`${t} s`:`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)} min`}function Y(e){return typeof e.end_time!=`number`}function nn(e,t){return!t.length||t.includes((e.label||``).toLowerCase())||t.includes(W(e).toLowerCase())}function rn(e){return W(e)||G(e)}function an(e){let t=W(e);return t?`${G(e)}: ${t}`:G(e)}function on(e,t,n){return[an(e),K(e),J(e.start_time,t),Y(e)?n:tn(e)].filter(Boolean).join(` · `)}function X(e,t){if(!t)return{newer:void 0,older:e[0]};let n=e.findIndex(e=>e.id===t.id);return{newer:n>0?e[n-1]:null,older:n>=0?e[n+1]:void 0}}function sn(e,t,n){switch(e){case`ArrowLeft`:return X(t,n).newer;case`ArrowRight`:return X(t,n).older;case`Home`:return n?null:void 0;case`End`:return t[t.length-1]}}var cn=`M8 5v14l11-7z`,ln=`M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z`,un=`M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z`;function Z({path:e,className:t}){return/* @__PURE__ */ a(`svg`,{className:t,viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ a(`path`,{d:e})})}function dn({event:e,picture:t,lang:n,word:r,selected:s,onSelect:c}){let l;l=t&&`src`in t?/* @__PURE__ */ a(`img`,{src:t.src,alt:``,draggable:!1}):t?/* @__PURE__ */ a(z,{}):/* @__PURE__ */ a(`div`,{className:`spinner`});let u=/* @__PURE__ */ o(i,{children:[l,e.has_clip?/* @__PURE__ */ a(Z,{path:cn,className:`clip`}):null,Y(e)?/* @__PURE__ */ a(`span`,{className:`running`}):null,/* @__PURE__ */ o(`span`,{className:`caption`,children:[/* @__PURE__ */ a(`span`,{className:`what`,children:rn(e)}),/* @__PURE__ */ a(`span`,{className:`when`,children:J(e.start_time,n)})]})]});return c?/* @__PURE__ */ a(`button`,{type:`button`,className:`event${s?` selected`:``}`,title:on(e,n,r(`frigate_event_inProgress`)),"aria-pressed":!!s,onClick:c,children:u}):/* @__PURE__ */ a(`div`,{className:`event`,title:on(e,n,r(`frigate_event_inProgress`)),children:u})}function er({live:n,history:r,event:i,clip:s,picture:c,getThumbnail:l,onClipFail:u,onSelect:d,lang:f,word:p}){let m=t(null),h=t(null);e(()=>{let e=setTimeout(()=>m.current?.focus({preventScroll:!0}),100);return()=>clearTimeout(e)},[]);let g=i?.id??``;e(()=>{h.current?.querySelector(`.selected`)?.scrollIntoView?.({block:`nearest`,inline:`nearest`,behavior:`smooth`})},[g]);let _=r.kind===`events`?r.events:[],{newer:v,older:y}=X(_,i),b,x=c&&`src`in c?c.src:void 0,S;if(b=i?s?/* @__PURE__ */ a(`video`,{src:s,poster:x,controls:!0,autoPlay:!0,muted:!0,playsInline:!0,onError:u},i.id):x?/* @__PURE__ */ a(`img`,{src:x,alt:rn(i)}):c?/* @__PURE__ */ o(`div`,{className:`hint error`,children:[/* @__PURE__ */ a(z,{}),/* @__PURE__ */ a(`span`,{children:`error`in c?c.error:``})]}):/* @__PURE__ */ a(B,{}):n,i){let e=i.zones?.length?i.zones.join(`, `):``,t=[J(i.start_time,f,!0),Y(i)?``:tn(i),e].filter(Boolean);S=/* @__PURE__ */ o(`div`,{className:`details`,children:[/* @__PURE__ */ o(`div`,{className:`what`,children:[/* @__PURE__ */ a(`span`,{children:an(i)}),K(i)?/* @__PURE__ */ a(`span`,{className:`score`,children:K(i)}):null,Y(i)?/* @__PURE__ */ a(`span`,{className:`running-text`,children:p(`frigate_event_inProgress`)}):null]}),/* @__PURE__ */ a(`div`,{className:`info`,children:t.join(` · `)}),i.data?.description?/* @__PURE__ */ a(`div`,{className:`description`,children:i.data.description}):null]})}else S=/* @__PURE__ */ a(`div`,{className:`details`,children:/* @__PURE__ */ o(`div`,{className:`what`,children:[/* @__PURE__ */ a(`span`,{className:`live-dot`}),/* @__PURE__ */ a(`span`,{children:p(`frigate_live`)})]})});let C=null;_.length?C=_.map(e=>/* @__PURE__ */ a(dn,{event:e,picture:l(e),lang:f,word:p,selected:e.id===i?.id,onSelect:()=>d(e)},e.id)):r.kind!==`loading`&&(C=/* @__PURE__ */ a(`span`,{className:`note`,children:p(r.kind===`none`?`noHistory`:`noEvents`)}));let w=p(v===null?`frigate_live`:`frigate_event_newer`);return/* @__PURE__ */ o(`div`,{ref:m,className:`viewer`,tabIndex:-1,onKeyDown:e=>{if(e.target.tagName===`VIDEO`)return;let t=sn(e.key,_,i);t!==void 0&&(e.preventDefault(),d(t))},children:[/* @__PURE__ */ a(`div`,{className:`stage`,children:b}),/* @__PURE__ */ o(`div`,{className:`meta`,children:[/* @__PURE__ */ a(`button`,{type:`button`,className:`nav`,disabled:v===void 0,title:w,"aria-label":w,onClick:v===void 0?void 0:()=>d(v),children:/* @__PURE__ */ a(Z,{path:ln})}),S,/* @__PURE__ */ a(`button`,{type:`button`,className:`nav`,disabled:!y,title:p(`frigate_event_older`),"aria-label":p(`frigate_event_older`),onClick:y?()=>d(y):void 0,children:/* @__PURE__ */ a(Z,{path:un})})]}),/* @__PURE__ */ o(`div`,{ref:h,className:`strip`,role:`group`,"aria-label":p(`frigate_events`),children:[/* @__PURE__ */ o(`button`,{type:`button`,className:`event live${i?``:` selected`}`,"aria-pressed":!i,onClick:()=>d(null),children:[/* @__PURE__ */ a(`span`,{className:`live-dot`}),/* @__PURE__ */ a(`span`,{children:p(`frigate_live`)})]}),C]})]})}var tr=class{options;timer=null;requesting=!1;running=!1;generation=0;constructor(e){this.options=e}start(){this.stop(),this.running=!0,this.poll()}stop(){this.running=!1,this.generation++,this.timer&&=(clearTimeout(this.timer),null)}reschedule(){this.running&&this.timer&&(clearTimeout(this.timer),this.timer=null,this.poll())}async poll(){let e=this.options.getCamera();if(!this.running||this.requesting||!e)return;this.requesting=!0;let t=this.generation,n=Date.now();try{let n=await this.options.getSocket().sendTo(e.instance,`snapshot`,{camera:e.name,...this.options.getParams()});if(t!==this.generation)return;n?.error?this.options.onError(n.error):n?.data?this.options.onFrame(n.data):this.options.onError(`No data`)}catch(e){t===this.generation&&this.options.onError(e.toString())}finally{this.requesting=!1,this.scheduleNext(Date.now()-n)}}scheduleNext(e){this.running&&(this.timer=setTimeout(()=>{this.timer=null,this.poll()},Math.max(0,this.options.getInterval()-e)))}},nr=720,rr=2,ir=100,ar=10,or=15e3,sr=class{#e;#t=/* @__PURE__ */ new Map;#n=/* @__PURE__ */ new Map;#r=[];#i=/* @__PURE__ */ new Set;#a=0;#o=0;constructor(e){this.#e=e}get(e,t,n){let r=this.#t.get(e);if(r)return this.#t.delete(e),this.#t.set(e,r),{src:r};let i=this.#n.get(e);return i===void 0?(this.#i.has(e)||(this.#i.add(e),this.#r.push({key:e,instance:t,message:n}),this.#s()),null):{error:i}}forgetErrors(){this.#n.clear()}keepOnly(e){let t=this.#r.filter(t=>!e.has(t.key));if(t.length){this.#r=this.#r.filter(t=>e.has(t.key));for(let e of t)this.#i.delete(e.key)}}clear(){this.#o++,this.#t.clear(),this.#n.clear(),this.#r=[],this.#i.clear(),this.#a=0}#s(){for(;this.#a<this.#e.parallel&&this.#r.length;){let e=this.#r.shift();this.#a++,this.#c(e,this.#o)}}async#c(e,t){let n=``,r=``,i=this.#e.getSocket(),a;try{if(!i)throw Error(`no connection`);let t=await Promise.race([i.sendTo(e.instance,`frigate:getEventPicture`,e.message),new Promise((e,t)=>{a=setTimeout(()=>t(/* @__PURE__ */ Error(`no answer`)),or)})]);t?.data?n=ce(t.data,t.contentType):r=t?.error||`no picture`}catch(e){r=e instanceof Error?e.message:String(e)}finally{clearTimeout(a)}if(t===this.#o){if(this.#a--,this.#i.delete(e.key),n)for(this.#t.set(e.key,n);this.#t.size>this.#e.keep;)this.#t.delete(this.#t.keys().next().value);else console.warn(`[frigate] Picture of the event ${e.message.event}: ${r}`),this.#n.set(e.key,r);this.#s(),this.#e.onChange()}}},cr=class e{#e;#t;constructor(e){this.#e=new sr({...e,parallel:rr,keep:ir}),this.#t=new sr({...e,parallel:1,keep:ar})}static#n(e){return`${e.id}|${Y(e)?`running`:`ended`}`}getThumbnail(t,n){return n.thumbnail?.startsWith(`data:image/`)?{src:n.thumbnail}:this.#e.get(e.#n(n),t,{event:n.id,kind:`thumbnail`})}getSnapshot(t,n,{bbox:r,timestamp:i}){if(n.has_snapshot===!1)return this.getThumbnail(t,n);let a=this.#t.get(`${e.#n(n)}|${r}|${i}`,t,{event:n.id,kind:`snapshot`,height:nr,bbox:r,timestamp:i});if(a)return a;let o=this.getThumbnail(t,n);return o&&`src`in o?o:null}keepThumbnails(t){this.#e.keepOnly(new Set(t.map(t=>e.#n(t))))}forgetErrors(){this.#e.forgetErrors()}clear(){this.#e.clear(),this.#t.clear()}};function Q(e){return`${U(e)}.history.json`}function lr(e){return`${e.instance}.events.history.json`}var ur=class extends ut{#e=new cr({getSocket:()=>this.socket,onChange:()=>this.render()});#t=null;#n=null;#r=/* @__PURE__ */ new Set;get livePaused(){return this.dialogOpen&&!!this.#n}get showEmptyHistory(){return!1}getClipUrl(e){return null}startCamera(){this.#e.clear(),this.#r.clear(),this.#t=null,this.#n=null}onDialogToggled(){this.dialogOpen||(this.#n=null,this.#e.keepThumbnails([]))}getObjectIds(e){let t=super.getObjectIds(e),n=k(e.camera);return n?[...t,Q(n)]:t}getStateIds(e){let t=k(e.camera),n=t?this.#i(t):null;return n?[n]:[]}#i(e){let t=this.objects[Q(e)];return t?Q(e):t===null?lr(e):null}getHistory(){let e=this.camera,t=e?this.#i(e):null;if(!e||!t)return{kind:`loading`};if(this.objects[t]===null)return{kind:`none`};let n=this.states[t];if(n===void 0)return{kind:`loading`};let r=typeof n?.val==`string`?n.val:``;this.#t?.json!==r&&(this.#t={json:r,events:dt(r)},this.#e.forgetErrors());let i=et(this.settings),a=t===lr(e);return{kind:`events`,events:this.#t.events.filter(t=>(!a||t.camera===e.name)&&nn(t,i)).slice(0,de(this.settings))}}getThumbnail=e=>this.camera?this.#e.getThumbnail(this.camera.instance,e):null;trimThumbnails(e){e.kind===`events`&&this.#e.keepThumbnails(this.#n?[...e.events,this.#n]:e.events)}#a=e=>{this.#n=e,this.render()};#o(e){return this.showEmptyHistory||!!this.#n||e.kind===`events`&&e.events.length>0}getCameraDialog(){let e=super.getCameraDialog();return{...e,draw:()=>{let t=this.getHistory();return this.#o(t)?this.#s(t):e.draw()},getStyles:()=>this.#o(this.getHistory())?st:at}}#s(e){let t=e.kind===`events`?e.events:[],n=this.#n,r=n?t.find(e=>e.id===n.id)||n:null,i=r?.has_clip&&!this.#r.has(r.id)?this.getClipUrl(r.id):null;return this.trimThumbnails(e),/* @__PURE__ */ a(er,{live:/* @__PURE__ */ a(V,{view:this.getView(!0),alt:this.camera?.name||``}),history:e,event:r,clip:i,picture:r&&this.camera?this.#e.getSnapshot(this.camera.instance,r,{bbox:!!this.settings.bbox,timestamp:!!this.settings.timestamp}):null,getThumbnail:this.getThumbnail,onClipFail:()=>{r&&!this.#r.has(r.id)&&(console.warn(`[frigate] The clip ${i} does not load. Showing the snapshot.`),this.#r.add(r.id),this.render())},onSelect:this.#a,lang:this.systemLang,word:this.word})}},$={resolved:!1,url:``,route:``,reason:``},dr={disabled:`frigate_web_disabled`,noInstance:`frigate_web_noInstance`,noAddress:`frigate_web_noAddress`,error:`frigate_web_error`},ei=class extends ur{#e=se();#t=$;#n=0;#r=!1;#i=0;#a=``;#o=``;#s=!1;#c=new tr({getSocket:()=>this.socket,getCamera:()=>this.socket?this.camera:null,getParams:()=>({height:A(this.settings,this.dialogOpen),bbox:!!this.settings.bbox,timestamp:!!this.settings.timestamp}),getInterval:()=>1e3/j(this.settings),onFrame:e=>{this.#a=e,this.#o=``,this.render()},onError:e=>{this.#o=e,this.render()}});getRestartKey(e){return e.webUrl||``}startCamera(){super.startCamera(),this.#r=!1,this.#a=``,this.#o=``,this.#i++,this.#e||this.#l()}stopCamera(){this.#n++,this.#t=$}syncDelivery(){let e=this.isRunning&&this.#d()&&!this.livePaused;e!==this.#s&&(this.#s=e,e?this.#c.start():this.#c.stop())}onDialogToggled(){super.onDialogToggled(),this.#c.reschedule()}async#l(){let e=this.socket,t=this.camera;if(!e||!t)return;let n=t.instance,r=++this.#n;this.#t=$;let i=setTimeout(()=>{r===this.#n&&(console.warn(`[frigate] "frigate:getWebUrl" to ${n}: no answer within ${M} ms. Taking the pictures over the socket meanwhile.`),this.#t={...this.#t,resolved:!0},this.render())},M),a,o=``;try{!(a=await e.sendTo(n,`frigate:getWebUrl`,{hostname:window.location.hostname}))?.url&&!a?.reason&&(o=`answer without an address: ${JSON.stringify(a)}`)}catch(e){o=`request failed: ${String(e)}`}finally{clearTimeout(i)}r===this.#n&&(o&&console.warn(`[frigate] "frigate:getWebUrl" to ${n}: ${o}. Taking the pictures over the socket.`),this.#t={resolved:!0,url:a?.url||``,route:a?.route||``,reason:a?.url?``:a?.reason||``},this.#o=``,this.render())}#u(){let e=this.settings.webUrl||this.#t.url;return e?e.replace(/\/+$/,``)===window.location.origin?``:e:null}#d(){return this.#e||this.#r||this.#t.resolved&&!this.#t.reason&&this.#u()===null}#f(e){let t=this.#u();return!this.camera||t===null?null:le(t,this.#t.route,this.camera,`stream.mjpeg`,{fps:j(this.settings),height:A(this.settings,e),bbox:this.settings.bbox?1:void 0,timestamp:this.settings.timestamp?1:void 0})}getClipUrl(e){let t=this.#e?null:this.#u();return!this.camera||t===null?null:le(t,this.#t.route,this.camera,`events/${encodeURIComponent(e)}/clip.mp4`)}#p(e,t){this.#r||!this.isRunning||(console.warn(`[frigate] The stream ${e}: ${t}. Taking the pictures over the socket.`),this.#r=!0,this.#o=``,this.render())}getView(e){if(this.#d())return this.#o?{kind:`hint`,text:this.#o,error:!0}:this.#a?{kind:`frame`,src:ce(this.#a)}:{kind:`loading`};if(!e&&this.dialogOpen)return{kind:`none`};let t=this.#f(e);return t===null?this.#t.reason?{kind:`hint`,text:this.word(dr[this.#t.reason]||`frigate_stream_needs_web`)}:{kind:`loading`}:{kind:`stream`,src:t,id:`${t}#${this.#i}`,onFail:e=>this.#p(t,e)}}};function ti({tile:e,history:t,position:n,getThumbnail:r,lang:i,word:s,editMode:c,onOpen:l}){let u;u=t.kind===`loading`?/* @__PURE__ */ a(`div`,{className:`events empty`,children:/* @__PURE__ */ a(`div`,{className:`spinner`})}):t.kind===`none`||!t.events.length?/* @__PURE__ */ a(`div`,{className:`events empty`,children:/* @__PURE__ */ a(`span`,{className:`note`,children:s(t.kind===`none`?`noHistory`:`noEvents`)})}):/* @__PURE__ */ a(`div`,{className:`events`,children:t.events.map(e=>/* @__PURE__ */ a(dn,{event:e,picture:r(e),lang:i,word:s},e.id))});let d=[`history`,`pos-${n}`,c?`edit`:`clickable`];return/* @__PURE__ */ o(`div`,{className:d.join(` `),role:c?void 0:`button`,tabIndex:c?void 0:0,title:c?void 0:s(`openHistory`),onClick:c?void 0:l,onKeyDown:c?void 0:e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),l())},children:[/* @__PURE__ */ a(`div`,{className:`live`,children:e}),u]})}(function(e,t){let n=e;customElements.get(n)||customElements.define(n,t)})(`iob-frigate-history`,class extends ei{constructor(){super();let e=document.createElement(`style`);e.textContent=ot(),this.shadowRoot.append(e)}get showEmptyHistory(){return!0}getClipUrl(e){return this.settings.clips===!1?null:super.getClipUrl(e)}renderContent(e){if(!this.camera)return super.renderContent(e);let t=/* @__PURE__ */ a(H,{view:e,label:this.settings.showName===!1?``:this.getLabel(),alt:this.camera.name,editMode:this.editMode,onOpen:null,word:this.word}),n=this.getHistory();return this.trimThumbnails(n),/* @__PURE__ */ a(ti,{tile:t,history:n,position:tt(this.settings),getThumbnail:this.getThumbnail,lang:this.systemLang,word:this.word,editMode:this.editMode,onOpen:this.openCamera})}});