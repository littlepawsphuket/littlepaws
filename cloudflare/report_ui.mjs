import {reportDateText} from './display_date.mjs';
export function reportScreen({
  translateLabel,
  node,
  results,
  message,
  today,
  reload,
  isActive,
  openRecord,
  canExport,
  back,
}) {
  const names = {
    occupancy:"ปฏิทินการเข้าพัก",
    reservations:"พฤติกรรมการจอง",
    retention:"การกลับมาพักซ้ำ",
    quality:"คุณภาพการดูแล",
    engagement:"การมีส่วนร่วมบนไทม์ไลน์",
    packages:"ผลการใช้ Stay Pass",
    loyalty:"ผลตอบรับสมาชิก Rewards",
    workload:"ภาระงานของทีม",
    seasons:"ฤดูกาลและแนวโน้ม",
    alerts:"รายการที่ต้องติดตาม",
    monthly:"สมุดสรุปประจำเดือน",

    overview:"สรุปการเงินผู้บริหาร", closing:"สรุปยอดประจำวัน",
    services:"มูลค่าบริการ", advances:"เงินล่วงหน้าและสิทธิ์คงเหลือ",
    expenses:"วิเคราะห์รายจ่าย", forecast:"ประมาณการรับเงิน",
    families:"มูลค่าลูกค้า", benefits:"ส่วนลดและสิทธิประโยชน์",
    finance: "รายรับ–รายจ่าย",
    balances: "ยอดค้างชำระ",
    boarding: "การจองและการเข้าพัก",
    coupons: "การใช้คูปอง",
    customers: "ลูกค้าใหม่และลูกค้ากลับมาใช้ซ้ำ",
  };
  const sections = [
    ["ภาพรวมและการเงิน",["overview","finance","closing","expenses","balances"]],
    ["บริการและการจอง",["services","forecast","advances","boarding","occupancy","reservations"]],
    ["ลูกค้าและสิทธิ์",["families","customers","benefits","coupons","retention","packages","loyalty"]],
    ["การดูแลและทีมงาน",["quality","engagement","workload"]],
    ["วางแผนและติดตาม",["alerts","seasons","monthly"]]
  ];
  const current = today();
  const ahead = n => new Date(Date.parse(current)+(n-1)*86400000).toISOString().slice(0,10);
  const [year, month] = current.split("-").map(Number);
  let state = {
    name: "overview",
    start: current.slice(0, 7) + "-01",
    end: current,
    lang: document.documentElement.lang,
  };
  let generation = 0;
  const query = () =>
    new URLSearchParams(
      Object.entries(state).filter(
        ([key, value]) => key !== "name" && value !== "",
      ),
    );
  const button = (text, action) =>
    Object.assign(node("button", text), { type: "button", onclick: action });
  const field = (label, input) => {
    const wrapper = node("label", label);
    wrapper.append(input);
    return wrapper;
  };
  const select = (label, choices, value) => {
    const input = node("select");
    input.setAttribute("aria-label", label);
    for (const [id, text] of choices) input.append(new Option(text, id));
    input.value = value || "";
    return input;
  };
  function format(value, type, lang) {
    if (value === null || value === undefined || value === "") return "—";
    if (type === "date")
      return reportDateText(value);
    if (type === "money")
      return new Intl.NumberFormat(lang === "en" ? "en-GB" : "th-TH", {
        style: "currency",
        currency: "THB",
      }).format(value / 100);
    return String(value);
  }
  function render({ report, choices }) {
    const activeGeneration = ++generation;
    const toolbar = Object.assign(node("section"), { className: "card report-workspace-toolbar" });
    toolbar.append(button("กลับไปหน้าตั้งค่า", back));
    const form = Object.assign(node("form"), { className: "report-filters" });
    const group = className => Object.assign(node("div"), { className });
    const heading = group("report-selection");
    const dates = group("report-dates");
    const shortcuts = group("report-shortcuts");
    const fields = group("report-options");
    const name = select("รายงาน", [], state.name);
    for(const [label,keys] of sections){
      const options = Object.assign(node("optgroup"),{label});
      for(const key of keys) options.append(new Option(names[key],key));
      name.append(options);
    }
    name.value=state.name;
    const snapshot=["advances","alerts"].includes(state.name);
    const monthly=state.name==="monthly";
    const quick=group("report-quick");
    for(const [key,label] of [["occupancy","ปฏิทิน"],["alerts","ติดตาม"],["monthly","สรุปเดือน"]]){
      const control=button(label,()=>{name.value=key;name.onchange();});
      control.setAttribute("aria-pressed",String(state.name===key));
      quick.append(control);
    }
    toolbar.append(quick);
    const language = select(
      "ภาษารายงาน",
      [
        ["th", "ไทย"],
        ["en", "English"],
      ],
      state.lang,
    );
    const start = Object.assign(node("input"), {
      type: "date",
      value: state.start,
      required: true,
    });
    const end = Object.assign(node("input"), {
      type: "date",
      value: state.end,
      required: true,
    });
    heading.append(
      field("รายงาน", name),
      field("ภาษารายงาน", language),
    );
    dates.append(
      field("ตั้งแต่", start),
      field("ถึง", end),
    );
    const chosenMonth=Object.assign(node("input"),{type:"month",value:state.start.slice(0,7),required:true,pattern:"[0-9]{4}-(0[1-9]|1[0-2])"});
    const selectMonth=value=>{
      start.value=value+"-01";
      end.value=new Date(Date.parse(value+"-01")+32*86400000).toISOString().slice(0,7)+"-01";
      end.value=new Date(Date.parse(end.value)-86400000).toISOString().slice(0,10);
    };
    if(monthly)dates.replaceChildren(field("เดือนรายงาน",chosenMonth));
    const filters = {};
    const add = (key, label, options) => {
      const input = select(label, [["", "ทั้งหมด"], ...options], state[key]);
      fields.append(field(label, input));
      filters[key] = input;
    };
    if (state.name === "finance") {
      add("kind", "ประเภท", [
        ["income", "รายรับ"],
        ["expense", "รายจ่าย"],
        ["refund", "เงินคืน"],
      ]);
    }
    if (["finance","expenses"].includes(state.name)) {
      add(
        "category",
        "หมวดหมู่",
        choices.categories.map((value) => [value, translateLabel(value)]),
      );
    }
    if (["boarding", "balances"].includes(state.name)) {
      add(
        "customer",
        "ลูกค้า",
        choices.customers.map((value) => [String(value.id), value.name]),
      );
    }
    if(state.name==="forecast"){
      filters.basis=select("อิงวันที่",[["checkin","วันเข้าพัก"],["checkout","วันรับกลับ"]],state.basis||"checkin");
      fields.append(field("อิงวันที่",filters.basis));
    }
    if (["boarding","balances","services"].includes(state.name)) {
      add("service", "ประเภทบริการ", [
        ["overnight", "ฝากค้างคืน"],
        ["daycare", "ฝากระหว่างวัน"],
        ["monthly", "ฝากรายเดือน"],
      ]);
    }
    if (["boarding","balances"].includes(state.name)) {
      add("status", "สถานะ", [
        ["checked_in", "กำลังเข้าพัก"],
        ["completed", "กลับบ้านแล้ว"],
      ]);
    }
    if (state.name === "customers")
      add("segment", "กลุ่มลูกค้า", [
        ["registered", "เพิ่มโปรไฟล์"],
        ["first_booking", "จองครั้งแรก"],
        ["new", "ฝากครั้งแรก"],
        ["returning", "กลับมาฝาก"],
      ]);
    if (state.name === "coupons") {
      const input = Object.assign(node("input"), {
        type: "text",
        inputMode: "numeric",
        pattern: "[0-9]{6}",
        maxLength: 6,
        value: state.code || "",
      });
      fields.append(field("รหัสคูปอง", input));
      filters.code = input;
    }
    const submit = Object.assign(node("button", "แสดงรายงาน","filter"), {
      type: "submit",
    });
    submit.className = "report-apply";
    const apply = () => {
      end.setCustomValidity(
        start.value > end.value ? "วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น" : "",
      );
      if (!form.reportValidity()) return;
      if(monthly)selectMonth(chosenMonth.value);
      state = {
        name: name.value,
        lang: language.value,
        start: start.value,
        end: end.value,
        ...Object.fromEntries(
          Object.entries(filters).map(([key, input]) => [
            key,
            input.value.trim(),
          ]),
        ),
      };
      generation++;
      message.textContent = "";
      reload();
    };
    shortcuts.append(
      button("เดือนปัจจุบัน", () => {
        start.value = current.slice(0, 7) + "-01";
        end.value = new Date(Date.UTC(year, month, 0))
          .toISOString()
          .slice(0, 10);
        apply();
      }),
      button("ปีปัจจุบัน", () => {
        start.value = year + "-01-01";
        end.value = year + "-12-31";
        apply();
      }),
    );
    const setRange=(first,last)=>{start.value=first;end.value=last;apply();};
    if(state.name==="forecast"){
      shortcuts.classList.add("report-horizons");
      shortcuts.replaceChildren(...[7,30,90].map(n=>button(n+" วัน",()=>setRange(current,ahead(n)))));
    }
    if(state.name==="closing"){
      const yesterday=ahead(0);
      shortcuts.replaceChildren(button("วันนี้",()=>setRange(current,current)),button("เมื่อวาน",()=>setRange(yesterday,yesterday)));
    }
    if(monthly){
      const choose=value=>{chosenMonth.value=value;apply();};
      shortcuts.replaceChildren(button("เดือนนี้",()=>choose(current.slice(0,7))),
        button("เดือนที่แล้ว",()=>choose(new Date(Date.UTC(year,month-1,0)).toISOString().slice(0,7))));
    }
    form.append(heading);
    if(!snapshot)form.append(dates,shortcuts);
    if(fields.children.length)form.append(fields);
    else submit.classList.add("report-wide");
    form.append(submit);
    form.onsubmit = (event) => {
      event.preventDefault();
      apply();
    };
    form.oninput = () => end.setCustomValidity("");
    name.onchange = () => {
      if(!snapshot && (!start.value || !end.value || start.value>end.value)){
        name.value=state.name;
        apply();
        return;
      }
      generation++;
      const next=name.value;
      if(next==="closing"||next==="alerts")start.value=end.value=current;
      else if(next==="monthly"||next==="occupancy")selectMonth(current.slice(0,7));
      else if(next==="seasons"){start.value=year+"-01-01";end.value=year+"-12-31";}
      else if(next==="retention"){start.value=ahead(-179);end.value=current;}
      else if(next==="forecast"){start.value=current;end.value=ahead(30);}
      else if(["alerts","forecast","closing","monthly","seasons","retention","occupancy"].includes(state.name)){
        start.value=current.slice(0,7)+"-01";end.value=current;
      }
      state = {
        name: name.value,
        lang: language.value,
        start: start.value,
        end: end.value,
      };
      reload();
    };
    language.onchange = apply;
    toolbar.append(form);
    if (report.error) {
      results.replaceChildren(toolbar);
      return;
    }
    const output = Object.assign(node("section"), { className: "card report-workspace-output" });
    const hero=group("report-heading");
    hero.append(node("small","LITTLE PAWS   /   "+(report.lang==="en"?"BUSINESS REPORT":"รายงานธุรกิจ")),
      node("h2", report.title),
      node(
        "p",
        report.start===report.end ? format(report.start,"date",report.lang) :
        format(report.start, "date", report.lang) +
          " – " +
          format(report.end, "date", report.lang),
      ),
    );
    output.append(hero);
    const summary = Object.assign(node("div"), { className: "report-summary" });
    for (const item of report.summary) {
      const stat = Object.assign(item.tag?button("",()=>showDetails(item)):node("div"), { className: "report-stat" });
      if(item.projectedNet)stat.classList.add("report-projected-net");
      stat.append(
        node("small", item.label),
        node("strong", format(item.value, item.type, report.lang)),
      );
      if(item.previous!==undefined){
        const delta=item.value-item.previous;
        const change=(delta>0?"+":"")+format(delta,item.type,report.lang);
        const percent=item.previous>0 && Math.abs(delta*100/item.previous)>=0.05?" ("+(delta>0?"+":"")+(delta*100/item.previous).toFixed(1)+"%)":"";
        stat.append(node("small",(report.lang==="en"?"Change ":"เปลี่ยนแปลง ")+change+percent));
      }
      if(item.tag)stat.append(node("small",report.lang==="en"?"Details ↘":"ดูรายการ ↘"));
      summary.append(stat);
    }
    output.append(summary,node("p",reportDateText(report.note)));
    if (report.peakDay)
      output.append(
        node(
          "p",
          (report.lang === "en" ? "Peak day · " : "วันสูงสุด · ") +
            format(report.peakDay, "date", report.lang),
        ),
      );
    const exports = Object.assign(node("div"), { className: "actions" });
    const base = "/api/reports/" + state.name;
    for (const [kind, label] of [
      ["xlsx", "Excel"],
      ["html", "เปิดแบบพิมพ์"],
      ["pdf", monthly?(report.lang==="en"?"PDF · 8 pages":"PDF · 8 หน้า"):"PDF"],
    ]) {
      if (kind === "pdf" && !canExport) continue;
      exports.append(
        Object.assign(node("a", label), {
          href: base + "." + kind + "?" + query(),
          className: "button secondary",
          target: "_blank",
          rel: "noopener",
        }),
      );
    }
    if (canExport)
      exports.append(
        button("รูปภาพ PNG", async (event) => {
          const control = event.currentTarget;
          control.disabled = true;
          message.textContent = "กำลังสร้างรูป…";
          try {
            const response = await fetch(base + ".png?" + query());
            if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/png")) throw Error();
            const source = URL.createObjectURL(await response.blob());
            if (!isActive() || generation !== activeGeneration) {
              URL.revokeObjectURL(source);
              return;
            }
            const dialog = Object.assign(node("dialog"), {
              className: "report-image-dialog",
            });
            dialog.setAttribute("aria-label", "ตัวอย่างรูปภาพรายงาน");
            const img = Object.assign(node("img"), {
              src: source,
              alt: report.title,
              className: "coupon-preview",
            });
            const save = Object.assign(node("a", "บันทึกรูปภาพ"), {
              href: source,
              download: "little-paws-" + state.name + ".png",
              className: "button",
              target: "_blank",
              rel: "noopener",
            });
            dialog.append(
              button("ปิด", () => dialog.close()),
              img,
              save,
              node("p", "แตะค้างที่รูปเพื่อบันทึกหรือแชร์"),
            );
            dialog.onclose = () => {
              URL.revokeObjectURL(source);
              dialog.remove();
            };
            document.body.append(dialog);
            dialog.showModal();
            message.textContent = "";
          } catch {
            if (isActive() && generation === activeGeneration)
              message.textContent = "สร้างรูปภาพไม่สำเร็จ กรุณาลองใหม่";
          } finally {
            control.disabled = false;
          }
        }),
      );
    const files=node("details");
    files.className="report-files";
    files.open=monthly;
    files.append(node("summary","ดาวน์โหลดและพิมพ์"),exports);
    output.append(files);
    if (canExport)
      files.append(
        node(
          "p",
          report.lang === "en"
            ? "Image exports include the summary and charts."
            : "รูปภาพส่งออกแสดงสรุปและกราฟ",
        ),
      );
    if (report.chart?.months.length) {
      const chart = Object.assign(node("div"), {
        className: "dashboard-trend",
      });
      const max = Math.max(
        1,
        ...report.chart.months.flatMap((item) => item.values.map(Math.abs)),
      );
      const colors = ["#42766a", "#b26b37", "#936477"];
      const legend=group("report-legend");
      report.chart.series.forEach((series,index)=>{
        const key=node("span",series);
        key.style.borderColor=colors[index%3];
        legend.append(key);
      });
      const readout=node("p");
      readout.setAttribute("aria-live","polite");
      for (const item of report.chart.months) {
        const column = Object.assign(node("div"), {
          className: "dashboard-month",
        });
        const bars = Object.assign(node("div"), {
          className: "dashboard-bars",
        });
        item.values.forEach((value, index) => {
          const bar = Object.assign(node("span"), {
            className: "dashboard-bar",
            title:
              report.chart.series[index] +
              " · " +
              format(value, report.chart.type, report.lang),
          });
          bar.setAttribute("aria-label", bar.title);
          bar.style.height = Math.max(1, (Math.abs(value) / max) * 100) + "%";
          bar.style.backgroundColor = colors[index % colors.length];
          bars.append(bar);
        });
        const tickLabel=reportDateText(item.month);
        const highlight=()=>{
          readout.textContent=tickLabel+"  ·  "+item.values.map((v,i)=>report.chart.series[i]+" "+format(v,report.chart.type,report.lang)).join("  ·  ");
        };
        const tick=button(tickLabel,highlight);
        column.onpointerenter=highlight;
        column.onclick=highlight;
        tick.onfocus=highlight;
        if(item===report.chart.months.at(-1))highlight();
        column.append(bars,tick);
        chart.append(column);
      }
      if(report.chart.label)output.append(node("h3",report.chart.label));
      output.append(legend,chart,readout);
    }
    if(report.calendar?.days.length){
      const calendar=group("receipt-calendar");
      const occupancy=report.calendar.basis==="occupancy";
      const capacity=report.calendar.capacity;
      const amounts=new Map(report.calendar.days);
      const months=[...new Set(report.calendar.days.map(([date])=>date.slice(0,7)))];
      const language=report.lang==="en"?"en-GB":"th-TH";
      const fmt=new Intl.DateTimeFormat(language,{month:"long",year:"numeric",timeZone:"UTC"});
      const weekday=new Intl.DateTimeFormat(language,{weekday:"short",timeZone:"UTC"});
      const caption=node("strong");
      caption.setAttribute("aria-live","polite");
      const grid=group("receipt-days");
      const prev=button("‹",()=>draw(-1)),next=button("›",()=>draw(1));
      prev.setAttribute("aria-label",report.lang==="en"?"Previous month":"เดือนก่อนหน้า");
      next.setAttribute("aria-label",report.lang==="en"?"Next month":"เดือนถัดไป");
      let month=occupancy?Math.max(0,months.indexOf(current.slice(0,7))):0;
      function draw(step){
        month+=step;
        const key=months[month];
        const first=new Date(key+"-01T00:00:00Z");
        caption.textContent=fmt.format(first);
        prev.disabled=month===0;next.disabled=month===months.length-1;
        grid.replaceChildren();
        for(let i=0;i<7;i++)grid.append(node("small",weekday.format(Date.UTC(2026,1,1+i))));
        for(let i=0;i<first.getUTCDay();i++)grid.append(node("span"));
        for(let i=1;i<=31;i++){
          const day=key+"-"+String(i).padStart(2,"0");
          if(new Date(day).getUTCMonth()!==first.getUTCMonth())break;
          if(!amounts.has(day)){grid.append(node("span",i));continue;}
          const value=amounts.get(day);
          const description=occupancy?String(value)+(capacity?" / "+capacity:""):format(value,"money",report.lang);
          const full=format(day,"date",report.lang)+" · "+description;
          const control=button(String(i),()=>showDetails({tag:day,label:full}));
          control.setAttribute("aria-label",full);
          control.title=full;
          if(occupancy){
            const level=!capacity?"na":value>=capacity?"full":value>=capacity*.8?"busy":value>=capacity*.5?"mid":"low";
            control.dataset.load=level;
            if(day===current)control.setAttribute("aria-current","date");
          }
          control.append(node("small",occupancy?String(value):description));
          grid.append(control);
        }
      }
      const nav=group("receipt-nav");
      nav.append(prev,caption,next);
      calendar.append(node("h3",report.groups[0].label),nav,grid);
      if(occupancy){
        const key=group("occupancy-key");
        if(capacity)for(const [level,label] of [["low","< 50%"],["mid","50–79%"],["busy","80–99%"],["full","≥ 100%"]]){
          const mark=node("span",label);mark.dataset.load=level;key.append(mark);
        }
        calendar.append(key,node("p",report.lang==="en"?"Lower number = dogs. Select a day for details.":"เลขล่างคือจำนวนสุนัข แตะวันที่เพื่อดูรายชื่อ"));
      }
      output.append(calendar);
      draw(0);
    }
    const sectionsGrid=group("report-sections");
    for (const group of report.groups) {
      if(!group.items.length)continue;
      const block=node("details");
      if(monthly)block.dataset.page=String(report.groups.indexOf(group)+2).padStart(2,"0");
      block.open=group.items.length<=10;
      block.append(node("summary", reportDateText(group.label)));
      sectionsGrid.append(block);
      for (const [label, value] of group.items) {
        const entry = Object.assign(node("div"), {
          className: "dashboard-recent",
        });
        entry.append(
          node("span", reportDateText(label)),
          node("strong", format(value, group.type, report.lang)),
        );
        block.append(entry);
      }
    }
    output.append(sectionsGrid);
    if(monthly){results.replaceChildren(toolbar,output);return;}
    const sheet = Object.assign(node("div"), { className: "ledger-sheet" });
    const table = node("table"),
      head = node("thead"),
      header = node("tr"),
      body = node("tbody");
    for (const item of report.columns) header.append(node("th", item.label));
    head.append(header);
    table.append(head, body);
    sheet.append(table);
    const count=node("h3");
    count.tabIndex=-1;
    const reset=button("แสดงทั้งหมด",()=>showDetails());
    let offset = 0,visible=report.rows;
    function showDetails(item,focus=true){
      visible=item?.tag&&item.tag!=="net"?report.rows.filter(x=>x.tag===item.tag):report.rows;
      reset.hidden=visible===report.rows;
      count.textContent=(item?.label||(report.lang==="en"?"Records":"รายการ"))+" · "+visible.length;
      offset=0;body.replaceChildren();appendRows();
      if(focus&&(item||reset===document.activeElement)){
        count.focus({preventScroll:true});
        count.scrollIntoView({block:"center"});
      }
    }
    const more = button("แสดงรายการเพิ่มเติม", appendRows);
    function appendRows() {
      const pageSize=window.innerWidth<701?15:100;
      for (const item of visible.slice(offset, offset + pageSize)) {
        const tr = node("tr");
        item.values.forEach((value, index) => {
          const cell = node("td");
          cell.dataset.type=report.columns[index].type;
          cell.dataset.label=report.columns[index].label;
          const text = format(value, report.columns[index].type, report.lang);
          cell.append(
            index === 0 && item.link
              ? button(text, () => openRecord(item.link))
              : node("span", text),
          );
          if(item.review&&item.tag==="todo"&&index===item.values.length-1){
            const review=button(report.lang==="en"?"Mark reviewed":"ตรวจแล้ว",async()=>{
              review.disabled=true;
              try{
                const res=await fetch(base+"?review="+encodeURIComponent(item.review),{method:"POST"});
                if(!res.ok||!(await res.json()).ok)throw Error();
                if(generation===activeGeneration)reload();
              }catch{
                review.disabled=false;
                review.textContent=report.lang==="en"?"Retry":"ลองอีกครั้ง";
              }
            });
            cell.replaceChildren(review);
          }
          tr.append(cell);
        });
        body.append(tr);
      }
      offset += pageSize;
      more.hidden = offset >= visible.length;
    }
    if(report.calendar?.basis==="occupancy"){
      const day=report.calendar.days.some(([d])=>d===current)?current:report.calendar.days[0][0];
      showDetails({tag:day,label:format(day,"date",report.lang)},false);
    }else showDetails();
    output.append(count,reset,sheet,more);
    if (!report.rows.length)
      output.append(
        node(
          "p",
          report.lang === "en"
            ? "No records in this period."
            : "ไม่พบข้อมูลในช่วงที่เลือก",
        ),
      );
    results.replaceChildren(toolbar, output);
  }
  return { render, query, name: () => state.name };
}
