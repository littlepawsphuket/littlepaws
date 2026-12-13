import {customerColors as c} from './customer_palette.mjs';
// Export layouts only: booking/deposit/stay/care documents. Staff chrome is separate.
export const customerDocumentCss=`
:root{--accent:${c.charcoal};--tint:${c.soft};--doc-gold:${c.rose};--doc-line:${c.line}}
body{background:${c.ivory};color:${c.charcoal}}
header .logo{width:148px;height:77px;object-fit:contain;background:transparent;border-radius:0;padding:0;filter:brightness(0) invert(1)}header .brand>span{display:none}
.document-header{display:block}
.document-header>.brand{justify-content:center;width:100%;margin:0 auto 12px;min-height:77px}
.document-header>.brand .logo{display:block;flex:none;max-width:100%}
.document-header>.brand:not(:has(.logo)){font-size:16px;min-height:0}
.document-header>.brand:not(:has(.logo))>span{display:inline}
.document-header h1{text-align:center;margin:0 0 10px}
.document-header .document-heading{text-align:center;min-width:0}
.document-header .document-heading h1{margin:0 0 7px}
.document-header .document-meta{display:flex;justify-content:space-between;align-items:center;gap:14px;border-top:1px solid #e6c6a040;padding-top:12px}
.document-header .document-meta>.address{margin-left:auto}
.document-header .document-meta .status{margin:0;flex:none}
.document-header .reference{border-top:1px solid #e6c6a040;padding-top:10px}
header{border:1px solid transparent;background:linear-gradient(125deg,${c.charcoal},${c.deep}) padding-box,linear-gradient(115deg,${c.roseDark},${c.roseLight},${c.rose}) border-box;color:${c.ivory}}
header :is(h1,p,small,.brand,.reference,.booked){color:${c.ivory}}
header .status{color:${c.roseLight};border:1px solid ${c.rose};background:#ffffff08}
.sheet,.receipt{border-color:${c.rose};background:${c.surface}}
section,.fact,.dates,.received,.note{border-color:${c.line}}
.fact,.received,.points{background:${c.soft}}
.received strong,.balance,h2,h3{color:${c.charcoal}}
.identity,.pets,.service,.date small,.received p,.pass,.source{color:#715b4c}
footer{color:${c.charcoal};border-top:1px solid ${c.rose};padding-top:12px}
`;
export const customerWalletCss=`
.wallet-card .brand-lockup img{width:175px;height:91px;object-fit:contain;background:transparent;filter:none}.wallet-card .brand-lockup>strong{display:none}
.wallet-card{color:${c.charcoal};border-color:${c.rose};border-color:transparent;background:linear-gradient(135deg,${c.surface},${c.ivory}) padding-box,linear-gradient(115deg,${c.roseDark},${c.roseLight},${c.rose}) border-box;box-shadow:0 18px 50px #4c1d2414}
.wallet-card:before{border-color:#b8995f44}.wallet-card:after{border-color:#b8995f33}
.wallet-card :is(.eyebrow,.membership-mark,.size){color:${c.roseDark};border-color:${c.rose}}
.wallet-card :is(.balances>div,.summary-row,.details){border-color:${c.line}}
.wallet-card .spent{background:${c.charcoal}}.wallet-card .reserved{background:${c.rose}}.wallet-card .available{background:${c.roseDark}}
.wallet-card footer{border-color:${c.rose};color:${c.charcoal}}
`;
