CREATE TABLE IF NOT EXISTS promotions(
 id TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 1,
 status TEXT NOT NULL CHECK(status IN ('draft','active','off')),
 priority INTEGER NOT NULL CHECK(priority BETWEEN 0 AND 999),
 audience TEXT NOT NULL CHECK(audience IN ('all','member','vip','no_pass','expiring')),
 starts TEXT NOT NULL, ends TEXT NOT NULL, content TEXT NOT NULL CHECK(json_valid(content)),
 cover TEXT,photo TEXT,video TEXT,updated_by INTEGER,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS promotions_feed ON promotions(status,priority DESC,id);
INSERT OR IGNORE INTO promotions(id,status,priority,audience,starts,ends,content) VALUES('stay-pass','draft',10,'all','','','{"name":"Little Paws Stay Pass","title_th":"Little Paws Stay Pass","title_en":"Little Paws Stay Pass","brief_th":"ซื้อวันฝากล่วงหน้า เลือกใช้ทีละวันได้ตามวันว่าง ไม่ต้องฝากติดกัน","brief_en":"Prepay for stays and use your days as you go, subject to availability.","body_th":"ทริปสั้นหรือทริปยาวก็วางแผนได้ เลือกแพ็กเกจตามขนาดน้อง แล้วแบ่งใช้ได้หลายครั้ง","body_en":"Choose a package for your dog’s size and split your days across multiple stays.","terms_th":"กรุณาจองล่วงหน้าและรอการยืนยันทุกครั้ง ขึ้นอยู่กับวันว่างและเงื่อนไขของแพ็กเกจ","terms_en":"Advance booking and confirmation required. Subject to availability and package terms.","price_th":"","price_en":"","cta_th":"LINE @littlephuket","cta_en":"LINE @littlephuket","url":"https://lin.ee/9luEUW4","catalog":true}');
