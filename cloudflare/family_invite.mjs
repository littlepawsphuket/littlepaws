// Original inline illustration, no external assets or tracking requests.
function pup(fluffy){
 const fur=fluffy?'#efaa59':'#b96a38';
 return `<g transform="translate(${fluffy?82:179} 71) rotate(${fluffy?-8:9})"><g class="pup">
 <path d="M-31 42Q-29 10 0 11Q29 10 31 42" fill="#fff7df"/>
 <path d="M-30 23Q0 32 30 23L0 46Z" fill="${fluffy?'#32755d':'#b94e37'}"/>
 <g stroke="#753d26" stroke-width="1.6" stroke-linejoin="round">
 ${[-1,1].map(x=>`<g transform="scale(${x} 1)"><path fill="${fur}" d="M10-24Q43-66 41-37Q42-17 31-2Z"/><path fill="#f7b59a" stroke="none" d="M19-23Q38-49 36-36L31-12Z"/></g>`).join('')}
 <path fill="${fur}" d="M-35-7Q-32-32 0-32Q32-32 35-7${fluffy?'L42 4L37 5L42 15L35 14Q33 30 0 32Q-33 30-35 14L-42 15L-37 5L-42 4Z':'Q45 28 0 30Q-45 28-35-7Z'}"/>
 </g>
 <path fill="#fffaea" d="M${fluffy?'-10-30Q0-34 10-30L6-16':'-2-30L2-30L3-16'}Q4 0 23 4L34 5Q33 28 0 29Q-33 28-34 5L-23 4Q-4 0-4-16Z"/>
 ${[-1,1].map(x=>`<g transform="translate(${x*16} -4)"><ellipse cy="-10" rx="6" ry="3" fill="#ffdd9e"/><g class="wink"><ellipse rx="5" ry="6" fill="#38211b"/><circle cx="-1" cy="-2" r="1.6" fill="white"/></g><ellipse cx="${x*8}" cy="10" rx="6" ry="3" fill="#f9b097"/></g>`).join('')}
 <path fill="#3e2119" d="M-7 4C-8-2 8-2 7 4Q0 14-7 4M-10 11Q0 16 10 11Q0 32-10 11"/>
 <path fill="#f48280" d="M-5 16Q0 14 5 16Q5 26 0 25Q-5 25-5 16"/>
 </g></g>`;
}

export function familyInvite(href,en){
 return `<style>
 #family-hello{position:fixed;inset:0;margin:auto;width:min(360px,92vw);max-width:none;box-sizing:border-box;max-height:90vh;max-height:90dvh;overflow:auto;border:1px solid #f2dabc;border-radius:30px;padding:0 22px 22px;background:#fffbf3;color:#4d2919;text-align:center;box-shadow:0 24px 70px #29140447;font:inherit}
 #family-hello::backdrop{background:#28190e78;backdrop-filter:blur(3px)}
 #family-hello .garden{background:radial-gradient(ellipse at 50% 100%,#fff2c9 0 52%,transparent 53%),linear-gradient(#e1efdc,#f0f3df);margin:0 -22px 14px;border-bottom:3px solid #aec59d}
 #family-hello svg{display:block;width:100%;max-width:310px;height:auto;margin:auto}
 #family-hello button{position:absolute;right:9px;top:9px;width:42px;height:42px;min-height:0;padding:0;border:0;background:#fffaf1;color:#54321f;font:24px/1 sans-serif;border-radius:50%;cursor:pointer}
 #family-hello small{color:#42705a;letter-spacing:2px;font:bold 11px Georgia}
 #family-hello h2{margin:5px 0;font-size:22px;line-height:1.4;color:inherit}
 #family-hello p{font-size:15px;line-height:1.65;margin:6px 0 16px;color:#674b37}
 #family-hello a{display:block;border-radius:16px;background:#285940;color:white;padding:14px 4px;text-decoration:none;font-weight:bold;font-size:16px}
 @media(prefers-reduced-motion:no-preference){
 #family-hello[open]{animation:hello-rise .42s ease-out}
 #family-hello .pup{animation:hello-peek .68s .16s both}
 #family-hello svg>g:nth-of-type(2) .pup{animation-delay:.32s}
 #family-hello .wink{animation:hello-blink 2.4s 2}
 #family-hello .love{transform-origin:130px 32px;animation:hello-love 1.2s .7s 3 both}
 @keyframes hello-rise{from{opacity:0;transform:translateY(28px)}}
 @keyframes hello-peek{0%{transform:translateY(104px)}70%{transform:translateY(-5px)}100%{transform:translateY(0)}}
 @keyframes hello-blink{0%,68%,78%,100%{transform:scaleY(1)}73%{transform:scaleY(.09)}}
 @keyframes hello-love{0%{opacity:0;transform:scale(.4)}55%{transform:scale(1.18)}100%{opacity:1;transform:scale(1)}}}
 </style><dialog id="family-hello" aria-labelledby="hello-title">
 <div class="garden"><svg viewBox="0 0 260 111" aria-hidden="true">
 <path fill="#92b89a" d="M0 111V82Q18 77 25 99Q25 71 42 69L49 111M260 111V82Q242 77 235 99Q235 71 218 69L211 111"/>
 <path class="love" fill="#df7054" d="M130 39C100 17 124 12 130 23C137 12 160 17 130 39"/>
 <path fill="#dfa649" d="M30 45l3 8 7 3-7 3-3 8-3-8-7-3 7-3ZM219 59l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
 ${pup(true)}${pup(false)}</svg></div>
 <button type="button" aria-label="${en?'Close':'ปิด'}">×</button>
 <small>MY FAMILY PROFILE</small>
 <h2 id="hello-title">${en?'Welcome to our family!':'คุณพ่อคุณแม่ สวัสดีครับ!'}</h2>
 <p>${en?'Balen & Gucci here! Tap Family, enter the last 4 digits of your registered phone, then create a password to see your pets and benefits.':'บาเลนกับกุชชี่ชวนเปิดโปรไฟล์ครอบครัว<br>ไว้ดูข้อมูลน้องและสิทธิพิเศษของบ้านเรา<br>แตะ Family แล้วกรอก 4 ตัวท้ายของเบอร์<br>ที่ลงทะเบียนไว้ เพื่อตั้งรหัสผ่านได้เลยครับ'}</p>
 <a href="${href}">${en?'Set up Family':'ไปตั้งรหัสผ่านใน Family'} &nbsp; →</a></dialog>`;
}

export function showFamilyInvite(){
 const dialog=document.getElementById('family-hello');
 if(!dialog?.showModal)return;
 const key='lp-family-hello-v1';
 try{if(sessionStorage.getItem(key))return;}catch{}
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.showModal();
 try{sessionStorage.setItem(key,'1');}catch{}
}
