// Newest first. Keep entries free of customer data and internal references.
export const releases = [
  {version:'1.14.0',features:[['รับชำระเต็มจำนวนหรือบางส่วนได้จากรายละเอียดค้างชำระทั้งในช่วงที่เลือกและยอดข้ามเดือน','Record full or partial payments directly from current and carried balances on the dashboard.']],fixes:[]},
  {version:'1.13.0',features:[['แยกยอดค้างชำระข้ามเดือนเมื่อเลือกช่วงที่รวมเดือนปัจจุบัน แตะดูค่าใช้จ่ายและยอดคงเหลือรายเคสได้','See carried balances when the period includes this month. Tap to review charges and balances per stay.']],fixes:[['รวมยอดค้างยกมาในยอดคาดรับครั้งเดียว โดยรายรับจริงยังนับตามวันรับเงิน','Include prior balances once in expected receipts while keeping payments on their receipt dates.']]},
  {version:'1.12.0',features:[['จัดการโปรโมชั่นบนไทม์ไลน์ เลือกกลุ่มผู้ชม ตั้งเวลาเผยแพร่ และดูตัวอย่างบนมือถือได้','Manage timeline promotions, select audiences, schedule publication and preview on mobile.'],['ผู้ปกครองดูรายละเอียด Stay Pass ราคา และวิดีโอได้จากการ์ดแนะนำ','Families can open the Stay Pass card to see prices, details and video.']],fixes:[]},
  {version:'1.11.0',features:[['แสดงยอดค้างชำระจากการเข้าพักและรวมในยอดคาดรับตามเดือนที่เช็กอิน','Show outstanding stay balances in the dashboard and include them in projected receipts by check-in month.']],fixes:[]},
  {version:'1.10.0',features:[['คัดลอกข้อความพร้อมลิงก์ไทม์ไลน์เพื่อส่งทาง LINE ได้ทั้งรายตัวและครอบครัว','Copy a LINE message with an individual or family timeline link.']],fixes:[]},
  {version:'1.9.0',features:[['อัปโหลดวิดีโอไทม์ไลน์ได้สูงสุด 40 วินาทีต่อคลิป','Upload timeline videos up to 40 seconds per clip.']],fixes:[['ปรับข้อความและการตรวจความยาวคลิปก่อนอัปโหลดให้ตรงกับเซิร์ฟเวอร์','Match the upload guidance and duration checks to the server limit.']]},
  {version:'1.8.0',features:[['ออกใบเสร็จแยกตามยอดรับเงินแต่ละครั้งจากประวัติชำระเงิน พร้อมรายละเอียดค่าฝาก ค่ารับช้า และส่วนลด บันทึกเป็นรูปหรือ PDF ได้','Export a PNG or PDF receipt for each stay payment with boarding charges, late pickup and discounts.']],fixes:[['แยกยอดรับครั้งนี้จากยอดสะสมและคงเหลือล่าสุด ไม่นับการใช้เงินล่วงหน้าเป็นการรับเงินซ้ำ','Separate each receipt amount from current totals and exclude applied advances from new receipts.']]},
  {version:'1.7.0',features:[['ลด Paws VIP สำหรับค่าพักและค่ารับช้าที่เกินสิทธิ์ Stay Pass เมื่อต่อเวลาหรือเช็กเอาต์','Apply Paws VIP savings to additional cash nights and late pickup beyond Stay Pass coverage at extension or checkout.']],fixes:[['แยกส่วนลด Paws VIP ในสรุปการจอง การเข้าพัก ข้อความ LINE และเอกสาร','Show Paws VIP savings separately in booking and stay summaries, LINE messages and documents.']]},
  {
    version:'1.6.0',
    features:[
      ['แสดงประกาศความเป็นส่วนตัวก่อนเซ็นเช็กอิน พร้อมเก็บฉบับที่แสดงไว้กับข้อตกลง','Check-in now displays a privacy notice before signing and saves it with the agreement.']
    ]
  },
  {
    version:'1.5.1',
    fixes:[
      ['แสดงไอคอน LINE และ Facebook หน้าชื่อบัญชีในหน้าพนักงานและเอกสาร','Staff screens and documents now show LINE and Facebook icons before account names.']
    ]
  },
  {
    version:'1.5.0',
    features:[
      ['แตะเลือก LINE หรือ Facebook ก่อนใส่ชื่อในข้อมูลลูกค้า ระบบเลือกช่องทางให้เมื่อข้อมูลเดิมระบุไว้','Choose LINE or Facebook before entering a customer contact. Existing channel labels are recognized automatically.']
    ]
  },
  {
    version:'1.4.1',
    fixes:[
      ['เลือกเวลารับกลับที่เร็วขึ้นในหน้าต่อวันพัก Stay Pass แล้วตรวจยอดและโควตาก่อนยืนยันได้','Review an earlier pickup directly from the Stay Pass extension form before confirming charges and credits.']
    ]
  },
  {
    version:'1.4.0',
    features:[
      ['ดูและคัดลอกสรุปการจองพร้อมวันนัดและยอดคงเหลือเพื่อส่งทาง LINE จากหน้ารายละเอียดการจอง','Preview and copy booking dates and balances for LINE from booking details.']
    ]
  },
  {
    version:'1.3.0',
    features:[
      ['คัดลอกสรุปส่ง LINE ได้ทุกการเข้าพัก รวมถึงรายการที่ไม่ได้ต่อวันพัก','Copy a summary for LINE for any stay, including stays without extensions.']
    ]
  },
  {
    version:'1.2.0',
    features:[
      ['ดูสรุปการต่อพักและยอดคงเหลือจากหน้าสรุปการเข้าพัก แล้วคัดลอกไปส่งทาง LINE ได้','Preview stay extensions and outstanding balances, then copy the message for LINE.']
    ]
  },
  {
    version:'1.1.2',
    fixes:[
      ['ใช้กรอบมุมมนสีครีมแบบเดียวกันกับรูปโปรไฟล์น้องในหน้าพนักงานและหน้าผู้ปกครอง','Dog portraits now share the same rounded cream frame across staff and family screens.']
    ]
  },
  {
    version:'1.1.1',
    fixes:[
      ['ปรับรูปน้องหมาในหน้าภาพรวมให้มีกรอบมุมมนทั้งรายการที่กำลังพักและที่รอเข้าพัก','Rounded dog profile photos on the overview for current and upcoming stays.']
    ]
  },
  {
    version:'1.1.0',
    features:[
      ['แตะเลขเวอร์ชันท้ายหน้าเพื่อดูประวัติการอัปเดต แยกตามเวอร์ชัน','Tap the version at the bottom of the page to see what changed in each release.']
    ]
  },
  {
    version:'1.0.0',
    features:[
      ['ผู้ดูแลระบบเลือกได้ว่าจะเก็บมัดจำ บันทึกยอดที่โอนคืนแล้ว หรือเก็บเป็นเครดิตลูกค้าเมื่อยกเลิกการจองปกติก่อนเช็กอิน','When cancelling a standard booking before check-in, admins can keep the deposit, record a refund already sent or convert the deposit to customer credit.'],
      ['แสดงเลขเวอร์ชันแบบตัวเลขที่ท้ายหน้า','The footer now shows a numeric version.']
    ],
    fixes:[
      ['ยกเลิกการจองปกติที่รับมัดจำแล้วได้โดยไม่ต้องลบรายการรับเงินเดิม','Standard bookings with deposits can now be cancelled without deleting the original payment.']
    ]
  }
];

export function releaseHistory(language,revision){
  const en=language==='en', title=en?'Update history':'ประวัติการอัปเดต';
  const groups=[['features',en?'New features':'ฟีเจอร์ใหม่'],['fixes',en?'Fixes':'แก้ไขปัญหา']];
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const label=en?'Version':'เวอร์ชัน';
  return `<button type="button" class="staff-build-version" aria-haspopup="dialog" aria-controls="staff-history">${label} ${escape(revision || (en?'local build':'สำหรับทดสอบในเครื่อง'))} · ${title}</button>
    <dialog id="staff-history" aria-labelledby="history-title">
      <div class="history-head"><h2 id="history-title">${title}</h2><form method="dialog"><button autofocus>${en?'Close':'ปิด'}</button></form></div>
      ${releases.map(item=>`<section><h3>${label} ${item.version} ${item.version===revision?`<small>${en?'Current':'ปัจจุบัน'}</small>`:''}</h3>
        ${groups.map(([key,name])=>item[key]?.length?`<h4>${name}</h4><ul>${item[key].map(pair=>`<li>${escape(pair[en?1:0])}</li>`).join('')}</ul>`:'').join('')}</section>`).join('')}
    </dialog>`;
}
