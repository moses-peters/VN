import { themeCheckRun } from '@shopify/theme-check-node';
const root = process.argv[2];
const res = await themeCheckRun(root, undefined, () => {});
const offenses = res.offenses || res;
const mine = offenses.filter(o => /vn-|villa-niccolai|templates\/|_product-card|theme\.liquid|locales\/(it|en\.default)\.json|settings_/.test(o.uri));
console.log('total', offenses.length, 'relevant', mine.length);
for (const o of mine) console.log(o.severity, o.check, o.uri.split('/').slice(-2).join('/'), o.message.slice(0,200));
