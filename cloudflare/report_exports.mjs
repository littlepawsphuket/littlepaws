import {reportDateText} from './display_date.mjs';
import { documentAssets } from "./document_data.mjs";
import { escape, palette, picture } from "./document_layout.mjs";
import { renderExport, privateDocumentHeaders } from "./document_exports.mjs";
import { reportWorkbook } from "./report_xlsx.mjs";

export async function exportReport(env, report, format) {
  const filename = `little-paws-${report.name}-${report.start}-${report.end}-${report.lang}.${format}`;
  if (format === "xlsx")
    return new Response(reportWorkbook(report), {
      headers: {
        ...privateDocumentHeaders,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  if (format === "png" && report.chart?.months.length > 120) {
    return new Response(
      "Choose a shorter report period for the image export.",
      { status: 422, headers: privateDocumentHeaders },
    );
  }
  const assets = await documentAssets(env);
  const html = reportHtml(report, assets, format);
  if (new TextEncoder().encode(html).length > 5 * 1024 * 1024) {
    return new Response(
      "Choose a shorter report period for the document export.",
      { status: 422, headers: privateDocumentHeaders },
    );
  }
  return renderExport(env, {
    html,
    format,
    lang: report.lang,
    filename,
  });
}

export function reportHtml(report, { theme, logo, font, mascot }, format) {
  if(report.name==="monthly"&&format!=="png")return monthlyHtml(report,logo,font);
  const en = report.lang === "en",
    image = format === "png";
  const address = en
    ? [
        "163/206 Moo 5, iLeaf Town 2 Village, Soi 12",
        "Srisunthon, Thalang, Phuket 83110",
        "Telephone 081-426-6241",
      ]
    : [
        "163/206 ม.5 มบ.ไอลีฟทาวน์ 2 ซ.12",
        "ต.ศรีสุนทร อ.ถลาง จ.ภูเก็ต 83110",
        "โทร 081-426-6241",
      ];
  const [accent, tint] = palette[theme] || palette.classic;
  const slogan = en
    ? "Because every little paw deserves a whole lot of love."
    : "เพราะทุกอุ้งเท้าเล็ก ๆ สมควรได้รับความรักที่ยิ่งใหญ่";
  const pageFooter = format === "pdf"
    ? `@bottom-center{content:"Little Paws, Big Love.\\A ${slogan}";white-space:pre;text-align:center;font:9px/1.6 Sukhumvit,"Sukhumvit Set",sans-serif;color:${accent}}@bottom-right{content:counter(page);font:9px Sukhumvit,sans-serif;color:${accent}}`
    : "";
  const money = (value) =>
    new Intl.NumberFormat(en ? "en-GB" : "th-TH", {
      style: "currency",
      currency: "THB",
    }).format(value / 100);
  const date = (value) => value ? reportDateText(value) : "—";
  const value = (entry, type) =>
    entry === null || entry === undefined || entry === ""
      ? "—"
      : type === "money"
        ? money(entry)
        : type === "date"
          ? date(entry)
          : String(entry);
  const stats = report.summary
    .map(
      (item) =>
        `<div class="stat"><small>${escape(item.label)}</small><strong>${escape(value(item.value, item.type))}</strong></div>`,
    )
    .join("");
  let chart = "";
  if (report.chart?.months.length) {
    const colors = ["#257b69", "#bd6a5b", "#8b6baf"];
    const maximum = Math.max(
      1,
      ...report.chart.months.flatMap((item) => item.values.map(Math.abs)),
    );
    chart = `<section><h2>${escape(report.chart.label || (en ? "Monthly trends" : "แนวโน้มรายเดือน"))}</h2>${report.chart.months.map((item) => `<div class="month"><strong>${escape(reportDateText(item.month))}</strong>${item.values.map((amount, index) => `<div class="bar-row"><span>${escape(report.chart.series[index])}</span><div class="track"><div style="width:${Math.max(0, (Math.abs(amount) / maximum) * 100)}%;background:${colors[index % colors.length]}"></div></div><b>${escape(value(amount, report.chart.type))}</b></div>`).join("")}</div>`).join("")}</section>`;
  }
  const groups = report.groups
    .map(
      (group) =>
        `<section><h2>${escape(reportDateText(group.label))}</h2>${(image ? group.items.slice(0, 30) : group.items).map(([label, amount]) => `<div class="group-row"><span>${escape(reportDateText(label))}</span><b>${escape(value(amount, group.type))}</b></div>`).join("")}${image && group.items.length > 30 ? `<p>${en ? "More entries are available in Excel and PDF." : "ดูรายการเพิ่มเติมใน Excel และ PDF"}</p>` : ""}</section>`,
    )
    .join("");
  const details = image
    ? `<p>${en ? "Records in this report" : "จำนวนรายการในรายงาน"} · ${report.rows.length}</p>`
    : `<table><thead><tr>${report.columns.map((column) => `<th>${escape(column.label)}</th>`).join("")}</tr></thead><tbody>${report.rows.map((row) => `<tr>${row.values.map((entry, index) => `<td>${escape(value(entry, report.columns[index].type))}</td>`).join("")}</tr>`).join("")}</tbody></table>${!report.rows.length ? `<p>${en ? "No records in this period." : "ไม่พบข้อมูลในช่วงที่เลือก"}</p>` : ""}`;
  return `<!doctype html><html lang="${report.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(report.title)}</title><style>
    ${font ? `@font-face{font-family:Sukhumvit;src:url('${font}')} ` : ""}
    *{box-sizing:border-box}body{margin:0;background:${tint};color:#263c34;font:15px/1.6 Sukhumvit,"Sukhumvit Set",sans-serif}
    header{display:flex;align-items:center;gap:14px;background:${accent};color:white;padding:18px 28px}header .logo{width:62px;height:62px;object-fit:contain}header .identity{flex:1;min-width:0}header .identity small{display:block;font-size:11px;line-height:1.5}header .mascot{width:130px;height:72px;object-fit:contain;margin-left:auto}
    main{padding:26px}h1{font-size:28px;line-height:1.4;margin:0 0 8px}h2{font-size:18px;color:${accent};margin:0 0 12px}p{margin:8px 0 18px}.note{color:#52675d;font-size:13px}
    .summary{display:grid;grid-template-columns:repeat(${image ? 2 : 4},minmax(0,1fr));gap:12px;margin:20px 0}.stat{background:white;border:1px solid ${accent}22;border-radius:18px;padding:15px}.stat small{display:block;color:#62736b}.stat strong{display:block;color:${accent};font-size:24px;overflow-wrap:anywhere}
    section{border-radius:18px;background:white;padding:18px;margin:18px 0;break-inside:auto}.month{padding:10px 0;border-bottom:1px solid #e2ebe5;break-inside:avoid}.bar-row{display:grid;grid-template-columns:110px minmax(0,1fr) 120px;gap:10px;align-items:center;font-size:12px}.bar-row b{text-align:right}.track{height:10px;background:#edf2ef;border-radius:10px;overflow:hidden}.track div{height:100%;border-radius:10px}
    .group-row{display:flex;justify-content:space-between;gap:15px;padding:7px 0;border-bottom:1px solid #e2ebe5;break-inside:avoid}table{width:100%;border-collapse:collapse;background:white;font-size:11px;table-layout:fixed}th,td{padding:9px 7px;vertical-align:top;text-align:left;overflow-wrap:anywhere;border-bottom:1px solid #dfe8e2}th{background:${accent};color:white}thead{display:table-header-group}tr{break-inside:avoid}
    footer{text-align:center;padding:16px 26px 24px;font-size:12px;color:${accent}}footer strong{font-size:15px}footer p{margin:3px 0}
    @page{size:A4 landscape;margin:12mm 12mm 20mm;${pageFooter}} @media print{body{background:white;font-size:11px}header{padding:12px 18px}main{padding:18px 0}header,section,.summary,footer{-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:23px}h2{break-after:avoid}.stat strong{font-size:20px}footer{${format === "pdf" ? "display:none;" : ""}padding:3px;font-size:9px}footer strong{font-size:11px}footer p{margin:0}}
    </style></head><body><header>${picture(logo, "Little Paws", "logo")}<div class="identity"><strong>Little Paws Homestay Phuket</strong><small>${address.map(escape).join("<br>")}</small></div>${picture(mascot, "", "mascot")}</header><main><h1>${escape(report.title)}</h1><p>${escape(date(report.start))} – ${escape(date(report.end))}</p><p class="note">${escape(reportDateText(report.note))}</p><div class="summary">${stats}</div>${report.peakDay ? `<p>${en ? "Peak day" : "วันสูงสุด"} · ${escape(date(report.peakDay))}</p>` : ""}${chart}${groups}${details}</main><footer><strong>Little Paws, Big Love.</strong><p>${en ? "Because every little paw deserves a whole lot of love." : "เพราะทุกอุ้งเท้าเล็ก ๆ สมควรได้รับความรักที่ยิ่งใหญ่"} ❤️</p></footer></body></html>`;
}

// Cover plus seven fixed chapters. Only aggregate values are printed here.
function monthlyHtml(r,logo,font){
  const en=r.lang==='en',t=(th,english)=>en?english:th;
  const month=new Intl.DateTimeFormat(en?'en-GB':'th-TH',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(r.start));
  const amount=new Intl.NumberFormat(en?'en-GB':'th-TH',{style:'currency',currency:'THB'});
  const chapters=['OVERVIEW','CASH FLOW','OCCUPANCY','FAMILIES','MEMBERSHIP','DAILY CARE','PRIORITIES'];
  const notes=[
    r.note,
    t('รวมยอดตามวันที่รับและจ่ายเงินจริง ไม่นับการนำเงินล่วงหน้ามาชำระซ้ำ ตัวเลขเปรียบเทียบใช้เดือนปฏิทินก่อนหน้า','By payment date, excluding reuse of advances. Comparison uses the prior calendar month.'),
    t('รวมวันรับกลับและการจองล่วงหน้า อัตราทั้งสองเดือนใช้ความจุที่ตั้งไว้ในปัจจุบัน','Includes pickup days and future bookings. Both months use today’s configured capacity.'),
    t('นับครอบครัวครั้งเดียวตามวันเริ่มเข้าพักที่จบแล้ว ครอบครัวเดิมเคยพักก่อนต้นเดือน','Each family is counted once by completed arrival. Returning families have an earlier stay before this month.'),
    t('นับการขายและต่อแพ็กเกจตามวันที่ทำรายการ คะแนนแสดงยอดรับและแลกก่อนการปรับปรุง','Sales and renewals by transaction date. Points show earning and redemption entries before adjustments.'),
    t('นับกิจกรรมภายในด้วย วันที่ไม่มีโพสต์นับแยกรายตัว รวมวันรับกลับ ปฏิสัมพันธ์อิงวันที่ผู้ปกครองตอบรับ','Activities include internal records. Posting gaps count each dog-day including pickup. Interactions follow response dates.'),
    t('ตรวจรายละเอียดจากรายงานแต่ละหมวดและศูนย์ติดตามก่อนดำเนินการ','Check individual reports and follow-ups before taking action.')
  ];
  const footer=i=>`<footer><span>Little Paws Homestay Phuket</span><b>0${i} / 08</b></footer>`;
  return `<!doctype html><html lang="${r.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(r.title)} · ${escape(month)}</title><style>
    ${font?`@font-face{font-family:Sukhumvit;src:url('${font}')}`:''}
    @page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:19px/1.5 Sukhumvit,sans-serif;color:#422b1c;background:#ecdfce;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    article{display:flex;flex-direction:column;background:#fffaf2;margin:auto;position:relative;overflow:hidden;padding:18mm;width:210mm;height:296mm;break-after:page}
    article:last-child{break-after:auto}.cover{background:linear-gradient(133deg,#72472b,#351b11);color:#fff9ed}
    .cover:after{content:'';position:absolute;right:-55mm;top:-36mm;width:145mm;height:145mm;border-radius:50%;border:1px solid #e4c18777;box-shadow:0 0 0 16mm #f2c9970c,0 0 0 34mm #f2c9970b}
    .logo{width:52mm;filter:brightness(0) invert(1)}
    header,footer,.line{display:flex;align-items:center;justify-content:space-between;gap:20px}
    footer{margin-top:auto;font-size:15px;border-top:1px solid #d6b994;padding-top:5mm}
    header,small{font:bold 13px/1.5 Arial;letter-spacing:.18em;color:#825329}
    .cover small{margin-top:40mm;color:#ebc18b}h1{font-size:46px;line-height:1.25;margin:6mm 0}
    .cover h1{font-size:54px}.month{font-size:27px;color:#ffda9f}
    nav{margin-top:24mm;display:grid;grid-template-columns:1fr 1fr;gap:12px 20px;font-size:17px}
    nav div{padding:10px 0;border-top:1px solid #ffdeab55}nav b{margin-right:12px;color:#e6b277}
    em{font:italic 88px/1 Georgia;color:#b1834c;margin:12mm 0 0}section{border-top:1px solid #bd9767}
    .line{min-height:17mm;padding:3mm 0;border-bottom:1px solid #e8d6bd}
    .line b{font-size:22px;text-align:right;max-width:62%;overflow-wrap:anywhere}
    .line:first-child{padding:6mm;background:#f1e2cd;border-radius:0 0 14px 14px}
    .line:first-child b{font-size:27px}aside{margin-top:9mm;border-left:3px solid #bc8853;padding-left:5mm;font-size:17px;color:#72523b}
    @media screen{article{margin:16px auto;box-shadow:0 10px 30px #41291715}}
    @media screen and (max-width:810px){article{width:100%;height:auto;min-height:88vh;padding:7vw}nav{grid-template-columns:1fr;margin:24px 0}.cover small{margin-top:52px}.cover h1,h1{font-size:32px}em{font-size:55px}footer{margin-top:34px}.line,.line b,.line:first-child b{font-size:16px}header{font-size:11px}}
    </style><body><article class="cover">${picture(logo,'Little Paws','logo')||'<strong>Little Paws</strong>'}<small>MONTHLY REVIEW</small>
    <h1>${escape(r.title)}</h1><div class="month">${escape(month)}</div>
    <nav>${r.groups.map((g,i)=>`<div><b>0${i+2}</b>${escape(g.label)}</div>`).join('')}</nav>${footer(1)}</article>
    ${r.groups.map((g,i)=>`<article><header><span>${chapters[i]}</span>${escape(month)}</header><em>0${i+2}</em><h1>${escape(g.label)}</h1><section>
      ${g.items.map(([label,value])=>`<div class="line"><span>${escape(reportDateText(label))}</span><b>${escape(value==null?'—':g.type==='money'?amount.format(value/100):value)}</b></div>`).join('')}
      </section><aside>${escape(notes[i])}</aside>${footer(i+2)}</article>`).join('')}</body></html>`;
}
