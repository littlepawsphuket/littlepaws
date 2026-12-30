import base from './stay_terms.mjs';

// Increment when either notice changes. Signed stays retain their stored snapshots.
const revision='pdpa-1';
const notices={
  th:{
    heading:'การดูแลข้อมูลส่วนบุคคลของคุณ (PDPA)',
    items:[
      'Little Paws Homestay Phuket เป็นผู้ควบคุมข้อมูล ใช้ชื่อ ช่องทางติดต่อ ข้อมูลการจองและการดูแลน้อง รวมถึงลายเซ็น เพื่อยืนยันข้อตกลง ให้บริการรับฝาก ติดต่อกรณีฉุกเฉิน และส่งภาพหรือวิดีโอให้ครอบครัวตามสัญญา หากขาดข้อมูลที่จำเป็น เราอาจรับฝากไม่ได้',
      'เราใช้ข้อมูลการชำระเงินเพื่อคิดค่าบริการและปฏิบัติตามกฎหมายบัญชีและภาษี ผู้ที่อาจได้รับข้อมูลเท่าที่จำเป็น ได้แก่ ผู้ให้บริการระบบและชำระเงิน สัตวแพทย์ในกรณีฉุกเฉิน และหน่วยงานที่มีอำนาจตามกฎหมาย',
      'เราเก็บข้อมูลระหว่างให้บริการและเท่าที่จำเป็นต่อการจัดการข้อเรียกร้องภายในอายุความที่เกี่ยวข้อง ส่วนเอกสารทางบัญชีเก็บตามระยะเวลาที่กฎหมายกำหนด',
      'ติดต่อ 081-426-6241 หรือ LINE @littlephuket เพื่อขอเข้าถึง สำเนา แก้ไข ลบ โอน ยับยั้ง หรือคัดค้านการใช้ข้อมูล รวมถึงถอนความยินยอมที่เคยให้ได้ตามกฎหมาย คุณร้องเรียนต่อคณะกรรมการผู้เชี่ยวชาญได้',
      'การเซ็นครั้งนี้ไม่ใช่การยินยอมให้ส่งโฆษณาหรือเผยแพร่ภาพที่ระบุตัวคุณเพื่อประชาสัมพันธ์'
    ]
  },
  en:{
    heading:'Your personal data (PDPA)',
    items:[
      'Little Paws Homestay Phuket is the data controller. We use your name, contact details, booking and pet care records and signature to document our agreement, provide boarding, contact you in emergencies and share photos or videos with your family under our contract. Without essential information we may be unable to board your dog.',
      'We use payment information for billing and legal accounting and tax duties. As needed, recipients may include technology and payment providers, emergency vets and legally authorised authorities.',
      'We keep service records during service and as needed for claims within applicable limitation periods. Accounting records are kept for the legally required period.',
      'Call 081-426-6241 or contact LINE @littlephuket to request access, a copy, correction, deletion, portability or restriction, object to processing or withdraw any consent given, subject to applicable law. You may complain to the Expert Committee.',
      'Signing here does not give permission to send advertising or publish identifiable images of you for publicity.'
    ]
  }
};
export default Object.fromEntries(['th','en'].map(lang=>[lang,{
  language:lang,version:base.versions[lang]+'-'+revision,
  terms:{...base[lang],
    acknowledgement:lang==='th'?'ฉันยอมรับข้อตกลงการฝากเลี้ยง และรับทราบประกาศความเป็นส่วนตัว':'I accept the boarding terms and acknowledge the privacy notice.',
    sections:[...base[lang].sections,{...notices[lang],privacyRevision:revision}]}
}]));
