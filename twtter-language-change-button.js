// ==UserScript==
// @name         Twtter Language Change Button
// @namespace    https://github.com/PseudoCardiac
// @version      2026-09-11
// @description  adds quick language change button to twitter
// @author       42@PseudoCardiac
// @match        https://x.com/*
// ==/UserScript==

if (sessionStorage.getItem('reloadOnceMore') === '1') {
  sessionStorage.removeItem('reloadOnceMore');
  location.reload();
}

let _bearer;

async function getBearer() {
  if (_bearer) return _bearer;
  const cached = sessionStorage.getItem('x_bearer');
  if (cached) return (_bearer = cached);

  // 페이지가 이미 불러온 JS 파일 주소 수집
  const urls = [
    ...document.querySelectorAll('script[src]'),
  ].map(s => s.src);
  urls.push(
    ...performance.getEntriesByType('resource')
      .map(r => r.name)
      .filter(n => n.endsWith('.js'))
  );

  // main 번들을 우선 검사
  const sorted = [...new Set(urls)].sort(
    (a, b) => /main/.test(b) - /main/.test(a)
  );

  for (const u of sorted) {
    try {
      const text = await (await fetch(u)).text();
      const m = text.match(/AAAAAAAAAAAAAAAAAAAAA[A-Za-z0-9%]{30,}/);
      if (m) {
        _bearer = m[0];
        sessionStorage.setItem('x_bearer', _bearer);
        return _bearer;
      }
    } catch (_) { /* CORS 등으로 실패하면 다음 파일로 */ }
  }
  throw new Error('Bearer 토큰을 찾지 못했습니다.');
}

const getCt0 = () =>
  document.cookie.split('; ').find(c => c.startsWith('ct0='))?.split('=')[1];

const BEARER = await getBearer()
const FLOW_START_URL = 'https://api.x.com/1.1/onboarding/task.json?flow_name=uls_content_and_app_language_selector';
const START_BODY = {
  "input_flow_data": {
    "flow_context": {
      "debug_overrides": {},
      "start_location": {
        "location": "settings"
      }
    }
  },
  "subtask_versions": {
    "action_list": 2,
    "alert_dialog": 1,
    "app_download_cta": 1,
    "check_logged_in_account": 1,
    "choice_selection": 3,
    "contacts_live_sync_permission_prompt": 0,
    "cta": 7,
    "email_verification": 2,
    "end_flow": 1,
    "enter_date": 1,
    "enter_email": 2,
    "enter_password": 5,
    "enter_phone": 2,
    "enter_recaptcha": 1,
    "enter_text": 5,
    "enter_username": 2,
    "generic_urt": 3,
    "in_app_notification": 1,
    "interest_picker": 3,
    "js_instrumentation": 1,
    "menu_dialog": 1,
    "notifications_permission_prompt": 2,
    "open_account": 2,
    "open_home_timeline": 1,
    "open_link": 1,
    "phone_verification": 4,
    "privacy_options": 1,
    "security_key": 3,
    "select_avatar": 4,
    "select_banner": 2,
    "settings_list": 7,
    "show_code": 1,
    "sign_up": 2,
    "sign_up_review": 4,
    "tweet_selection_urt": 1,
    "update_users": 1,
    "upload_media": 1,
    "user_recommendations_list": 4,
    "user_recommendations_urt": 1,
    "wait_spinner": 3,
    "web_modal": 1
  }
}

async function task(url, body, clientLang) {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      authorization: 'Bearer ' + BEARER,
      'content-type': 'application/json',
      'x-csrf-token': getCt0(),
      'x-twitter-active-user': 'yes',
      'x-twitter-auth-type': 'OAuth2Session',
      'x-twitter-client-language': clientLang,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(res.status + ' ' + await res.text());
  return res.json();
}

async function setPrimary(lang, choices = ['en', 'ko', 'ja']) {
  const url = 'https://api.x.com/1.1/onboarding/task.json';
  const cur = document.documentElement.lang || 'ko';

  // 1) 흐름 시작 → 토큰 수령
  const s = await task(FLOW_START_URL, START_BODY, cur);

  // 2) 언어 선택 제출
  const selected = choices.includes(lang) ? choices : [lang, ...choices];
  const r = await task(url, {
    flow_token: s.flow_token,
    subtask_inputs: [{
      subtask_id: 'LanguageMultiSelectorSubtask',
      choice_selection: {
        link: 'next_link',
        selected_choices: selected,
        primary_choice: lang,
      },
    }],
  }, cur);

  // 3) 마무리 단계
  await task(url, { flow_token: r.flow_token, subtask_inputs: [] }, lang);
  sessionStorage.setItem('reloadOnceMore', '1');
  location.reload();
}

// setPrimary("ko");

const btn = document.createElement('button');
btn.innerHTML = `
<svg fill=white xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="5vmin" height="5vmin"><path d="M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1Zm3.241 10.5v-.001c-.1-2.708-.992-4.904-1.89-6.452a13.919 13.919 0 0 0-1.304-1.88L12 3.11l-.047.059c-.354.425-.828 1.06-1.304 1.88-.898 1.547-1.79 3.743-1.89 6.451Zm-12.728 0h4.745c.1-3.037 1.1-5.49 2.093-7.204.39-.672.78-1.233 1.119-1.673C6.11 3.329 2.746 7 2.513 11.5Zm18.974 0C21.254 7 17.89 3.329 13.53 2.623c.339.44.729 1.001 1.119 1.673.993 1.714 1.993 4.167 2.093 7.204ZM8.787 13c.182 2.478 1.02 4.5 1.862 5.953.382.661.818 1.29 1.304 1.88l.047.057.047-.059c.354-.425.828-1.06 1.304-1.88.842-1.451 1.679-3.471 1.862-5.951Zm-1.504 0H2.552a9.505 9.505 0 0 0 7.918 8.377 15.773 15.773 0 0 1-1.119-1.673C8.413 18.085 7.47 15.807 7.283 13Zm9.434 0c-.186 2.807-1.13 5.085-2.068 6.704-.39.672-.78 1.233-1.118 1.673A9.506 9.506 0 0 0 21.447 13Z"></path></svg>
`;
btn.style.cssText = 'cursor:pointer;background:transparent;border:transparent;position:sticky;align-self:flex-end;bottom:0px;right:0px;z-index:9999;padding:15px;';

const getLang = () =>
  document.cookie.match(/(?:^|; )lang=([^;]*)/)?.[1] || 'ko';

btn.onclick = () =>
  setPrimary(getLang().startsWith('ko') ? 'ja' : 'ko')
    .catch(e => alert(e.message));

setTimeout( () => {
    document.querySelector( "div[data-testid='sidebarColumn']" ).appendChild(btn);
}, 3000 );