// Persistent, DST-aware countdowns for events in any IANA time zone.
const DATUM_EVENTS_KEY = "datum-events-v1";
const DATUM_EVENT_LIMIT = 50;
class EventCountdown {
  constructor() {
    this.form = document.getElementById("event-form");
    this.titleInput = document.getElementById("event-title");
    this.dateInput = document.getElementById("event-datetime");
    this.zoneInput = document.getElementById("event-timezone");
    this.list = document.getElementById("event-list");
    this.count = document.getElementById("event-count");
    this.status = document.getElementById("event-status");
    this.events = this.read();
    this.zones = [
      ["Europe/Berlin","برلين · ألمانيا"],["Europe/London","لندن · المملكة المتحدة"],
      ["Europe/Paris","باريس · فرنسا"],["Europe/Istanbul","إسطنبول · تركيا"],
      ["Africa/Cairo","القاهرة · مصر"],["Asia/Amman","عمّان · الأردن"],
      ["Asia/Riyadh","الرياض · السعودية"],["Asia/Dubai","دبي · الإمارات"],
      ["Asia/Tokyo","طوكيو · اليابان"],["Asia/Singapore","سنغافورة"],
      ["Asia/Kolkata","نيودلهي · الهند"],["Asia/Bangkok","بانكوك · تايلاند"],
      ["America/New_York","نيويورك · الولايات المتحدة"],["America/Los_Angeles","لوس أنجلوس · الولايات المتحدة"],
      ["America/Toronto","تورونتو · كندا"],["America/Sao_Paulo","ساو باولو · البرازيل"],
      ["Australia/Sydney","سيدني · أستراليا"],["Pacific/Auckland","أوكلاند · نيوزيلندا"]
    ];
  }
  isValidZone(zone) {
    try { new Intl.DateTimeFormat("en",{timeZone:zone}).format(new Date()); return true; }
    catch { return false; }
  }
  read() {
    try {
      const value=JSON.parse(localStorage.getItem(DATUM_EVENTS_KEY)||"[]");
      if(!Array.isArray(value)) return [];
      return value.filter(event=>event&&typeof event.id==="string"&&typeof event.title==="string"&&event.title.trim()&&event.title.length<=100&&typeof event.zone==="string"&&this.isValidZone(event.zone)&&typeof event.at==="string"&&Number.isFinite(Date.parse(event.at))).slice(0,DATUM_EVENT_LIMIT);
    } catch { return []; }
  }
  localParts(date,zone) {
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
    return Object.fromEntries(parts.map(part=>[part.type,Number(part.value)]));
  }
  localDateTimeToInstant(value,zone) {
    const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if(!match||!this.isValidZone(zone)) return null;
    const [year,month,day,hour,minute]=match.slice(1).map(Number);
    const target=Date.UTC(year,month-1,day,hour,minute), check=new Date(target);
    if(check.getUTCFullYear()!==year||check.getUTCMonth()+1!==month||check.getUTCDate()!==day||hour>23||minute>59) return null;
    let candidate=target;
    for(let i=0;i<6;i++){
      const local=this.localParts(new Date(candidate),zone);
      const represented=Date.UTC(local.year,local.month-1,local.day,local.hour,local.minute);
      const delta=target-represented;
      if(delta===0) break;
      candidate+=delta;
    }
    const final=this.localParts(new Date(candidate),zone);
    if(final.year!==year||final.month!==month||final.day!==day||final.hour!==hour||final.minute!==minute) return null;
    return new Date(candidate);
  }
  persist() {
    try { localStorage.setItem(DATUM_EVENTS_KEY,JSON.stringify(this.events)); return true; }
    catch { this.status.textContent="تعذر الحفظ. قد تكون مساحة التخزين في المتصفح ممتلئة."; return false; }
  }
  populateZones() {
    this.zones.forEach(([zone,label])=>{const option=document.createElement("option");option.value=zone;option.textContent=label;this.zoneInput.append(option);});
    this.zoneInput.value=Intl.DateTimeFormat().resolvedOptions().timeZone||"Europe/Berlin";
    if(!this.zones.some(([zone])=>zone===this.zoneInput.value)) this.zoneInput.value="Europe/Berlin";
  }
  formatEventDate(event) {
    return new Intl.DateTimeFormat("ar",{timeZone:event.zone,weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(event.at));
  }
  render() {
    this.count.textContent=this.events.length+(this.events.length===1?" حدث محفوظ":" أحداث محفوظة");
    this.list.replaceChildren();
    if(!this.events.length){const empty=document.createElement("p");empty.className="event-empty";empty.textContent="أضف حدثك الأول لبدء العد التنازلي.";this.list.append(empty);return;}
    const now=Date.now();
    this.events.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
    this.events.forEach(event=>{
      const card=document.createElement("article");card.className="event-card";
      const top=document.createElement("div");top.className="event-card-top";
      const title=document.createElement("h3");title.textContent=event.title;
      const remove=document.createElement("button");remove.type="button";remove.className="event-remove";remove.dataset.eventRemove=event.id;remove.setAttribute("aria-label","حذف "+event.title);remove.textContent="×";
      top.append(title,remove);
      const date=document.createElement("p");date.className="event-zone";
      const label=this.zones.find(([zone])=>zone===event.zone)?.[1]||event.zone;
      date.textContent=this.formatEventDate(event)+" · "+label;card.append(top,date);
      const remaining=Date.parse(event.at)-now;
      if(remaining<=0){const done=document.createElement("div");done.className="event-finished";done.textContent=remaining>-60000?"حان موعد الحدث الآن":"انتهى هذا الحدث";card.append(done);}
      else {
        const total=Math.floor(remaining/1000);
        const parts=[{value:Math.floor(total/86400),label:"يوم"},{value:Math.floor(total%86400/3600),label:"ساعة"},{value:Math.floor(total%3600/60),label:"دقيقة"},{value:total%60,label:"ثانية"}];
        const countdown=document.createElement("div");countdown.className="event-countdown-value";countdown.setAttribute("aria-label","الوقت المتبقي");
        parts.forEach(part=>{const unit=document.createElement("span"),value=document.createElement("strong"),caption=document.createElement("small");value.textContent=String(part.value).padStart(2,"0");caption.textContent=part.label;unit.append(value,caption);countdown.append(unit);});
        card.append(countdown);
      }
      this.list.append(card);
    });
  }
  add(event) {
    event.preventDefault();
    const title=this.titleInput.value.trim(),zone=this.zoneInput.value,instant=this.localDateTimeToInstant(this.dateInput.value,zone);
    if(!title){this.status.textContent="اكتب اسماً للحدث أولاً.";this.titleInput.focus();return;}
    if(!instant){this.status.textContent="هذا الوقت غير صالح أو غير موجود بسبب تغيير التوقيت الصيفي. اختر وقتاً آخر.";this.dateInput.focus();return;}
    if(instant.getTime()<=Date.now()){this.status.textContent="اختر موعداً في المستقبل لبدء العد التنازلي.";this.dateInput.focus();return;}
    if(this.events.length>=DATUM_EVENT_LIMIT){this.status.textContent="وصلت إلى الحد الأقصى وهو 50 حدثاً. احذف حدثاً قديماً أولاً.";return;}
    const id=globalThis.crypto?.randomUUID?.()||("event-"+Date.now()+"-"+Math.random().toString(36).slice(2,9));
    this.events.push({id,title,zone,at:instant.toISOString()});
    if(!this.persist()){this.events.pop();return;}
    this.titleInput.value="";this.dateInput.value="";this.status.textContent="تم حفظ الحدث وبدء العد التنازلي على هذا الجهاز.";this.render();
  }
  remove(id) {
    const previous=this.events;this.events=this.events.filter(event=>event.id!==id);
    if(!this.persist()){this.events=previous;return;}
    this.status.textContent="تم حذف الحدث.";this.render();
  }
  escapeIcs(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/([,;])/g, "\\$1");
  }
  formatIcsDate(date) {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }
  foldIcsLine(line) {
    const encoder = new TextEncoder();
    const chunks = [];
    let chunk = "";
    let octets = 0;
    for (const character of String(line)) {
      const size = encoder.encode(character).length;
      if (octets + size > 75) {
        chunks.push(chunk);
        chunk = " " + character;
        octets = 1 + size;
      } else {
        chunk += character;
        octets += size;
      }
    }
    chunks.push(chunk);
    return chunks.join("\r\n");
  }
  exportCalendar() {
    if (!this.events.length) {
      this.status.textContent = "لا توجد أحداث لتصديرها إلى التقويم.";
      return;
    }
    const lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Datum//Global Event Countdown//AR",
      "CALSCALE:GREGORIAN", "METHOD:PUBLISH"
    ];
    this.events.forEach(event => {
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + this.escapeIcs(event.id + "@datum.local"),
        "DTSTAMP:" + this.formatIcsDate(new Date()),
        "DTSTART:" + this.formatIcsDate(new Date(event.at)),
        "SUMMARY:" + this.escapeIcs(event.title),
        "DESCRIPTION:" + this.escapeIcs("Datum event · " + event.zone),
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    const calendar = lines.map(line => this.foldIcsLine(line)).join("\r\n") + "\r\n";
    const blob = new Blob([calendar], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "datum-events-" + new Date().toISOString().slice(0, 10) + ".ics";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.status.textContent = "تم تجهيز ملف تقويم يحتوي على " + this.events.length + " أحداث. افتحه لاستيراد المواعيد.";
  }
  async copy() {
    if(!this.events.length){this.status.textContent="لا توجد أحداث لنسخها.";return;}
    const value=this.events.map(event=>event.title+" — "+this.formatEventDate(event)+" ("+event.zone+")").join("\n");
    try{await navigator.clipboard.writeText(value);this.status.textContent="تم نسخ قائمة الأحداث.";}
    catch{this.status.textContent="لم يتمكن المتصفح من الوصول إلى الحافظة. يمكنك نسخ المواعيد يدوياً من القائمة.";}
  }
  init() {
    if (!this.form || !this.list || !this.status) return;
    this.populateZones();
    this.form.addEventListener("submit",event=>this.add(event));
    this.list.addEventListener("click",event=>{const button=event.target.closest("[data-event-remove]");if(button)this.remove(button.dataset.eventRemove);});
    document.getElementById("event-copy").addEventListener("click",()=>this.copy());
    document.getElementById("event-export-ics").addEventListener("click",()=>this.exportCalendar());
    this.render();window.setInterval(()=>this.render(),1000);
  }
}
const eventCountdown=new EventCountdown();