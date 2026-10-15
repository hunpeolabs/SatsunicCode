import { initializeApp, getApps } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken } from 'firebase/app-check';
let appCheck;
window.s0AppCheck = async function () {
  const config = await (await fetch('/appcheck-config', {cache:'no-store'})).json();
  if (!config.firebase?.appId || !config.siteKey) throw new Error('Chưa xác minh cấu hình App Check.');
  const app = getApps()[0] ?? initializeApp(config.firebase, 'recaptcha-s0');
  appCheck ??= initializeAppCheck(app, {provider:new ReCaptchaEnterpriseProvider(config.siteKey),isTokenAutoRefreshEnabled:false});
  const token = await getToken(appCheck, window.location.pathname.endsWith('/appcheck-first'));
  return token.token;
};
