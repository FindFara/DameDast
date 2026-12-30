import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { ModuleNavigation } from '../src/DameDast.Web/wwwroot/platform/shared/module-navigation.js';
import { moduleProfilePage, moduleSettingsPage } from '../src/DameDast.Web/wwwroot/platform/shared/module-settings.js';
import { setLanguage } from '../src/DameDast.Web/wwwroot/i18n.js';
import { usesModuleNavigation, moduleConfig } from '../src/DameDast.Web/wwwroot/platform/shared/module-config.js';
import { workspaceIcon } from '../src/DameDast.Web/wwwroot/platform/shared/workspace-icons.js';
const icon = () => '<svg aria-hidden="true"></svg>';
const context = { space:'guest', product:'dastpor', records:[], session:{authenticated:false, passwordLogin:true} };

test('all provider widget views use the shared workspace, while app pages retain their own navigation', () => {
  for (const product of ['dastpor', 'sarosamoon', 'sarzaboon']) {
    assert.equal(usesModuleNavigation(product, 'workspace'), false);
    assert.equal(usesModuleNavigation(product, 'moduleSettings'), true);
    assert.equal(usesModuleNavigation(product, moduleConfig(product).home), true);
  }
  assert.equal(usesModuleNavigation('damedast', 'workspace'), false);
  assert.equal(moduleConfig('sarzaboon').homeHref, '#languageVocabulary');
});

test('finance navigation has one return action, a final avatar destination and a separate Settings page', () => {
  setLanguage('en');
  const dashboard = new ModuleNavigation({icon,session:()=>context.session});
  const {document} = parseHTML(dashboard.markup('dastpor','moduleProfile'));
  const sidebar = document.querySelector('.module-sidebar');
  assert.equal(sidebar.querySelectorAll('a[href="/"]').length,1);
  for (const [route,glyph] of moduleConfig('dastpor').groups.flatMap(([, , links]) => links)) {
    const link = sidebar.querySelector(`a[data-module-page="${route}"]`);
    assert.ok(link, `finance section ${route} is listed`);
    assert.equal(link.firstElementChild.outerHTML, workspaceIcon(glyph), `section ${route} uses the shared widget icon`);
  }
  assert.equal(sidebar.querySelector('.module-side-navigation img, .module-side-navigation svg'), null);
  // Named groups are collapsed by default and expand on demand.
  const toggles = [...sidebar.querySelectorAll('[data-module-nav-toggle]')];
  assert.equal(toggles.length, 4);
  assert.ok(toggles.every(toggle => toggle.getAttribute('aria-expanded') === 'false'));
  assert.ok([...sidebar.querySelectorAll('.module-nav-links')].slice(1).every(links => links.hidden));
  assert.equal(sidebar.querySelector('.module-nav-links').hidden, false);
  dashboard.handle({target: toggles[0]});
  assert.equal(toggles[0].getAttribute('aria-expanded'), 'true');
  assert.equal(toggles[0].closest('.module-nav-group').querySelector('.module-nav-links').hidden, false);
  const marketMarkup = parseHTML(dashboard.markup('dastpor','market')).document;
  const marketToggle = marketMarkup.querySelector('[data-module-page="market"]').closest('.module-nav-group').querySelector('[data-module-nav-toggle]');
  assert.equal(marketToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(sidebar.querySelectorAll('a[href="/dastpor#workspace"]').length,0);
  const profile = sidebar.querySelector('.module-profile');
  assert.equal(profile.getAttribute('href'),'#profile');
  assert.equal(profile.hasAttribute('aria-haspopup'),false);
  assert.equal(profile.hasAttribute('data-platform'),false);
  assert.equal(sidebar.querySelector('.module-sidebar-account').lastElementChild,profile);
  assert.equal(profile.getAttribute('aria-current'),'page');
  // Settings lives in the account page; the sidebar only keeps the workspace return action last.
  assert.equal(sidebar.querySelector('a[href="#settings"], .module-settings-entry'), null);
  assert.equal(sidebar.querySelector('.module-settings-links h2'), null);
  const utilities = sidebar.querySelector('[data-module-main-utilities]');
  assert.equal(utilities.textContent.trim(), 'Back to workspace');
  const footer = sidebar.querySelector('.module-sidebar-footer');
  assert.equal(footer.firstElementChild, utilities);
  assert.equal(footer.lastElementChild, sidebar.querySelector('.module-sidebar-account'));
  assert.equal(sidebar.querySelector('[data-platform="profile"],[data-module-settings]'),null);
  const sameSidebar = sidebar;
  dashboard.updateNavigation(document,'moduleSettings');
  assert.equal(document.querySelector('.module-sidebar'),sameSidebar);
  const menu = sidebar.querySelector('[data-module-menu-context="settings"]');
  assert.equal(menu.hidden,false);
  assert.equal(menu.querySelector('a').getAttribute('href'),'#settings/account');
  assert.equal(sidebar.querySelector('[data-module-menu-context="main"]').hidden,true);
  assert.equal(profile.hasAttribute('aria-current'),false);
  const mobile = document.querySelector('#module-menu');
  assert.equal(mobile.querySelector('.module-mobile-menu-footer .module-profile').getAttribute('href'),'#profile');
  assert.equal(sidebar.querySelector('.module-settings-back').textContent,'Back');
  assert.equal(sidebar.querySelector('[data-module-main-utilities]').hidden,true);
  assert.equal(mobile.querySelectorAll('a[href="/"]').length,1);
  assert.equal(mobile.querySelector('a[href="#settings"]'), null);
});

test('finance settings expose working preference controls and financial actions without workspace configuration', () => {
  setLanguage('en');
  const markup = section => parseHTML(moduleSettingsPage({...context,moduleSettingsSection:section},icon)).document;
  const account=markup();
  assert.equal(account.querySelector('[data-module-settings-panel]').dataset.moduleSettingsPanel,'account');
  assert.ok(account.querySelector('.settings-account-identity'));
  const appearance=markup('appearance');
  assert.equal(appearance.querySelector('h1').textContent,'Settings');
  assert.equal(appearance.querySelectorAll('input[name="themeChoice"]').length,2);
  const notifications=markup('notifications');
  assert.deepEqual([...notifications.querySelectorAll('[data-notification-kind]')].map(el=>el.dataset.notificationKind),['installments','goals','checks']);
  const backups=markup('backups');
  assert.ok(backups.querySelector('[data-action="backup-finance"]'));
  assert.ok(backups.querySelector('[data-action="restore-backup"]'));
  for(const document of [account,appearance,notifications,backups]) assert.equal(document.querySelector('dialog,[popover],[data-grid],[data-platform],[data-settings-section],[data-note-preference],[data-weekly-agenda-item]'),null);
});

test('account details and password setup render inline and escape the signed-in identity', () => {
  setLanguage('en');
  const session={authenticated:true,userId:'one',name:'<script>unsafe</script>',canSetPassword:true};
  const {document}=parseHTML(moduleProfilePage({...context,space:'google:one',session}));
  assert.equal(document.querySelector('h1').textContent,'User account');
  assert.ok(document.querySelector('[data-account-password="setup"]'));
  assert.ok(document.querySelector('[data-action="logout"]'));
  assert.equal(document.querySelector('dialog,[popover],script,[data-grid]'),null);
  assert.match(document.querySelector('.settings-account-identity').textContent,/<script>unsafe<\/script>/);
});

test('productivity and learning menus keep account and settings inline with module-specific controls', () => {
  setLanguage('fa');
  for (const product of ['sarosamoon','sarzaboon']) {
    const navigation=new ModuleNavigation({icon,session:()=>context.session});
    const {document}=parseHTML(navigation.markup(product));
    navigation.updateNavigation(document,product==='sarosamoon'?'moduleHome':'languageVocabulary');
    const side=document.querySelector('.module-sidebar');
    assert.equal(side.querySelector('[aria-current="page"]').getAttribute('href'),product==='sarosamoon'?'#home':'#languageVocabulary');
    assert.equal(side.querySelectorAll('a[href="/"]').length,1);
    assert.equal(side.querySelector('a[href="#organizer"]'),null);
    const drawer=document.querySelector('#module-menu');
    assert.deepEqual([...drawer.querySelectorAll('nav a')].map(a=>a.getAttribute('href')),[...side.querySelectorAll('nav a')].map(a=>a.getAttribute('href')));
    const trigger=document.querySelector('.module-mobile-nav').firstElementChild;
    assert.equal(trigger.textContent,'منو');
    assert.equal(trigger.querySelector('svg'),null);
    navigation.updateNavigation(document,'moduleSettings','notes');
    assert.equal(side.querySelector('[data-module-menu-context="settings"]').firstElementChild.querySelector('a').getAttribute('href'),'#settings/account');
    const account=parseHTML(moduleSettingsPage({...context,product},icon)).document;
    assert.ok(account.querySelector('.settings-account-identity'));
    const settings=section=>parseHTML(moduleSettingsPage({...context,product,moduleSettingsSection:section},icon)).document;
    assert.equal(settings('backups').querySelector('[data-action="backup-finance"]'),null);
    assert.ok(settings('backups').querySelector('[data-action="backup-notes"]'));
    assert.equal(settings('devices').querySelector('[download]'),null);
    const week=settings('week');
    const choices=[...week.querySelectorAll('[data-weekly-agenda-item]')].map(el=>el.dataset.weeklyAgendaItem);
    assert.deepEqual(choices,product==='sarosamoon'?['habit','todo']:['study','plan','essay','vocabulary','lesson']);
    if(product==='sarosamoon') {
      assert.ok(settings('notes').querySelector('[data-note-preference="view"]'));
      assert.deepEqual([...settings('calendar').querySelectorAll('[data-calendar-item]')].map(el=>el.dataset.calendarItem),['event','task','reminder']);
    }
  }
});

test('all companion menus share widget glyphs, collapsed groups and footer order in both languages', () => {
  for (const language of ['fa','en']) {
    setLanguage(language);
    for (const product of ['dastpor','sarosamoon','sarzaboon']) {
      const config=moduleConfig(product);
      const navigation=new ModuleNavigation({icon:()=>{throw Error('Legacy icon renderer used');},session:()=>context.session});
      const {document}=parseHTML(navigation.markup(product,config.home));
      for(const menu of document.querySelectorAll('.module-side-navigation')) {
        for(const [route,glyph] of config.groups.flatMap(([, , links])=>links)) {
          const link=menu.querySelector(`[data-module-page="${route}"]`);
          assert.equal(link.firstElementChild.outerHTML,workspaceIcon(glyph),`${product}.${route}`);
          assert.notEqual(link.firstElementChild.outerHTML,workspaceIcon('missing'),`Missing glyph for ${glyph}`);
        }
        assert.equal(menu.querySelector('img,svg'),null);
        const home=menu.querySelector(`[data-module-page="${config.home}"]`);
        assert.equal(home.closest('.module-nav-links').hidden,false);
        assert.equal(home.closest('.module-nav-group').querySelector('[data-module-nav-toggle]'),null);
        for(const toggle of menu.querySelectorAll('[data-module-nav-toggle]')) {
          assert.equal(toggle.getAttribute('aria-expanded'),'false');
          assert.equal(toggle.closest('.module-nav-group').querySelector('.module-nav-links').hidden,true);
        }
      }
      for(const shell of [document.querySelector('.module-sidebar'),document.querySelector('#module-menu')]) {
        const footer=shell.querySelector('.module-sidebar-footer');
        assert.equal(footer.firstElementChild.querySelector('.module-back').getAttribute('href'),'/');
        assert.equal(footer.lastElementChild.querySelector('.module-profile').getAttribute('href'),'#profile');
        assert.equal(shell.querySelector('a[href="#settings"], .module-settings-entry'),null);
      }
    }
  }
});

test('productivity and language active groups open on route changes in both sidebar and mobile drawer', () => {
  setLanguage('fa');
  for(const product of ['sarosamoon','sarzaboon']) {
    const navigation=new ModuleNavigation({icon,session:()=>context.session});
    const {document}=parseHTML(navigation.markup(product));
    const config=moduleConfig(product);
    assert.ok(config.groups.filter(([name])=>name).every(([, ,links])=>links.length<=3));
    for(const [route] of config.groups.flatMap(([, ,links])=>links)) {
      navigation.updateNavigation(document,route);
      for(const menu of document.querySelectorAll('.module-side-navigation')) {
        const active=menu.querySelector('[aria-current="page"]');
        assert.equal(active.dataset.modulePage,route);
        assert.equal(active.closest('.module-nav-links').hidden,false);
        const toggle=active.closest('.module-nav-group').querySelector('[data-module-nav-toggle]');
        if(toggle) assert.equal(toggle.getAttribute('aria-expanded'),'true');
      }
    }
    const drawer=document.querySelector('#module-menu');
    let closed=false;drawer.close=()=>{closed=true;};
    const toggle=drawer.querySelector('[data-module-nav-toggle]');
    navigation.handle({target:toggle});
    assert.equal(toggle.getAttribute('aria-expanded'),'false');
    assert.equal(closed,false,'Expanding a group must keep the drawer open');
    navigation.handle({target:toggle});
    assert.equal(toggle.getAttribute('aria-expanded'),'true');
    navigation.updateNavigation(document,'moduleSettings','appearance');
    for(const menu of document.querySelectorAll('.module-side-navigation')) {
      assert.equal(menu.getAttribute('aria-label'),'تنظیمات');
      assert.equal(menu.querySelector('[aria-current="page"]').dataset.moduleSettingsSection,'appearance');
    }
    navigation.updateNavigation(document,config.home);
    for(const menu of document.querySelectorAll('.module-side-navigation')) assert.equal(menu.querySelector('[aria-current="page"]').dataset.modulePage,config.home);
  }
});


