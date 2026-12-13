import {customerPaletteCss} from './customer_palette.mjs';
// Customer pages use the public website palette independently of staff themes.
// Do not import this stylesheet into the staff shell or modify shared palettes.
export const customerBrandTheme='classic';
export const customerBrandCss=`
body[data-customer-brand][data-theme]{--lp-accent:var(--customer-charcoal);--lp-page:var(--customer-ivory);--lp-soft:var(--customer-soft);--lp-border:var(--customer-line);--lp-surface:var(--customer-surface);--lp-ink:var(--customer-charcoal);--brand-teal:var(--customer-charcoal);--accent:var(--customer-charcoal);--season-card:var(--customer-soft);--season-border:var(--customer-line);background:var(--customer-ivory);color:var(--customer-charcoal)}
body[data-customer-brand] :is(input[type=checkbox],input[type=radio]){accent-color:var(--customer-charcoal)}
body[data-customer-brand] :is(input,select,textarea):focus-visible,body[data-customer-brand] :is(button,a):focus-visible{outline:2px solid var(--customer-rose-dark);outline-offset:3px}
body[data-customer-brand].family-private{--club-paper:var(--customer-ivory);--club-surface:var(--customer-surface);--club-ink:var(--customer-charcoal);--club-muted:var(--customer-muted);--club-deep:var(--customer-charcoal);--club-deep2:var(--customer-deep);--club-gold:var(--customer-rose-light);--club-line:var(--customer-line);--club-tint:var(--customer-soft);--family-action-bg:var(--customer-deep)}
body[data-customer-brand].family-private.family-vip{--club-deep:var(--customer-charcoal);--club-deep2:var(--customer-deep);--club-gold:var(--customer-rose-light);--family-action-bg:var(--customer-deep)}
body[data-customer-brand] main>header.timeline-header:not(.is-vip){--header-ink:var(--customer-charcoal);--header-gold:var(--customer-rose-dark);--header-line:var(--customer-line);--header-fill:var(--customer-charcoal);background:linear-gradient(120deg,var(--customer-surface),var(--customer-soft));border-color:var(--customer-line)}
body[data-customer-brand] main>header.timeline-header:not(.is-vip) .timeline-tier{background:var(--customer-soft);color:var(--customer-charcoal)}
body[data-customer-brand] nav a:not(.timeline-language){border-color:var(--customer-line)}
body[data-customer-brand] nav a[aria-current]{background:var(--customer-charcoal);color:var(--customer-surface);border-color:var(--customer-charcoal)}
body[data-customer-brand] .care-heart,body[data-customer-brand] .care-comment-actions button{background:var(--customer-surface);color:var(--customer-charcoal);border-color:var(--customer-line)}
body[data-customer-brand] .care-heart[aria-pressed=true],body[data-customer-brand] .care-comment-actions button[aria-pressed=true]{background:var(--customer-soft);color:var(--customer-charcoal);border-color:var(--customer-rose-dark)}
body[data-customer-brand] .care-discussion{background:var(--customer-soft);border-color:var(--customer-line)}
body[data-customer-brand] .care-comment{background:var(--customer-surface);border-color:var(--customer-line)}
body[data-customer-brand] .care-comment[data-author=staff]{background:var(--customer-soft);border-inline-start-color:var(--customer-charcoal)}
body[data-customer-brand] .care-comment-form textarea,body[data-customer-brand] .care-comment-editor textarea{background:var(--customer-surface);color:var(--customer-charcoal);border-color:var(--customer-line)}
`+customerPaletteCss;
