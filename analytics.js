/* Google Analytics (GA4). The Measurement ID below is the tyler.center web stream.
   The site is one page with desktop-style windows, so each window/channel a visitor opens
   is reported as its own page view (/view/read-later, /view/email, ...). */
(function(root) {
  const MEASUREMENT_ID='G-E8N9W5RNEG';
  const SITE='https://tyler.center';

  const slug=text=>String(text).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  const page=(path,name)=>({path,title:`${name} · Tyler.Center`});

  // Only the live site counts, and not the About me preview the site embeds of itself.
  function shouldTrack(id,hostname,framed) {
    return /^G-[A-Z0-9]+$/.test(id) && ['tyler.center','www.tyler.center'].includes(hostname) && !framed;
  }

  // Keep campaign tags so links like ?utm_source=resume are attributed; drop every other parameter.
  function campaign(search) {
    const kept=[...new URLSearchParams(search)].filter(([key])=>/^(utm_[a-z_]+|gclid)$/.test(key));
    return kept.length?`?${new URLSearchParams(kept)}`:'';
  }

  // What the visitor is looking at: the front window, and the channel or edition inside it.
  // A visitor's private saved channel is flagged so that nothing in it is reported.
  function currentView(doc,channel,channelTitle) {
    const chat=doc.querySelector('#appWindow'), email=doc.querySelector('#emailWindow');
    const chatOpen=!!chat && !chat.classList.contains('hidden-window');
    if(email && !email.hidden && (!chatOpen || Number(email.style.zIndex)>Number(chat.style.zIndex))) {
      const edition=email.classList.contains('reading-email') && email.querySelector('.email-letter h1')?.textContent;
      return edition?page(`/view/email/${slug(edition)}`,`Email: ${edition}`):page('/view/email','Email inbox');
    }
    if(!chatOpen)return null;
    if(channel==='private')return {private:true};
    if(channel==='home')return page('/view/about','About me');
    if(channel==='spider')return page('/view/spider-solitaire','Spider Solitaire');
    return channelTitle?page(`/view/${slug(channelTitle)}`,`#${channelTitle}`):null;
  }

  // Visitors in Europe are asked first. The time zone is the only hint a static site has, so
  // unknown or anonymized zones are asked too.
  const OUTSIDE_EUROPE_PREFIX=['Atlantic/Azores','Atlantic/Canary','Atlantic/Madeira','Atlantic/Faroe','Atlantic/Reykjavik',
    'Asia/Nicosia','Asia/Famagusta','Africa/Ceuta','Arctic/Longyearbyen','Indian/Reunion','Indian/Mayotte',
    'America/Guadeloupe','America/Martinique','America/Cayenne','America/Marigot'];
  function needsConsent(timeZone) {
    return !timeZone || /^(Europe\/|Etc\/|UTC$|GMT$)/.test(timeZone) || OUTSIDE_EUROPE_PREFIX.includes(timeZone);
  }

  // Loads Google's tag and reports views. Returns a switch for visitors who change their mind.
  function track(win,doc) {
    let allowed=true;
    const disable=hidden=>{win[`ga-disable-${MEASUREMENT_ID}`]=!allowed || hidden;};
    win.dataLayer=win.dataLayer || [];
    const gtag=function(){win.dataLayer.push(arguments);};
    const query=campaign(win.location.search);
    const onDesktop=!!doc.querySelector('#appWindow');

    gtag('js',new Date());
    // Set here rather than in config, which would override the per-view values below.
    gtag('set',{page_location:SITE+win.location.pathname+query});
    gtag('config',MEASUREMENT_ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    const script=doc.createElement('script');
    script.async=true;
    script.src=`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    doc.head.appendChild(script);

    // Ordinary pages such as /work/ are a single page view.
    if(!onDesktop) {
      gtag('event','page_view');
      return next=>{allowed=next;disable(false);};
    }

    let lastPath='', timer;
    const read=()=>{
      const id=typeof activeChannel==='undefined'?'home':activeChannel;
      return currentView(doc,id,typeof channelMeta==='function'?channelMeta(id)?.title:undefined);
    };
    const update=()=>{
      // Switch off immediately, before a click on a saved link can be measured.
      disable(!!read()?.private);
      clearTimeout(timer);
      timer=setTimeout(()=>{
        const view=read();
        if(!allowed || !view || view.private || view.path===lastPath)return;
        const values={page_location:SITE+view.path+query,page_title:view.title};
        if(lastPath)values.page_referrer=SITE+lastPath;
        lastPath=view.path;
        gtag('set',values);
        gtag('event','page_view');
      },600);
    };
    const observer=new win.MutationObserver(update);
    const watch=(selector,options)=>{const node=doc.querySelector(selector);if(node)observer.observe(node,options);};
    watch('#appWindow',{attributes:true,attributeFilter:['class','style']});
    watch('#emailWindow',{attributes:true,attributeFilter:['class','style','hidden'],childList:true,subtree:true});
    watch('#headerTitle',{childList:true});
    update();
    return next=>{allowed=next;if(!next)lastPath='';update();};
  }

  const CHOICE='tylers-shelf-analytics-consent';
  const STYLE=`
    .cookie-note{position:fixed;right:16px;bottom:16px;z-index:9999;box-sizing:border-box;width:320px;max-width:calc(100vw - 20px);padding:14px 16px;background:#f2eedc;color:#233e4e;border:1px solid #233e4e;box-shadow:5px 5px 0 #102e3e66;font:14px/1.45 Georgia,serif}
    .cookie-note strong{display:block;margin-bottom:4px;font:16px 'Special Elite','Courier New',monospace}
    .cookie-note p{margin:0 0 12px}
    .cookie-note a{color:inherit}
    .cookie-note div{display:flex;gap:10px}
    .cookie-note button{flex:1;min-height:44px;border:1px solid #233e4e;border-radius:0;background:#faf7ec;color:#233e4e;font:14px 'Special Elite','Courier New',monospace;cursor:pointer}
    .cookie-note button:hover{background:#233e4e;color:#f2eedc}
    .wallpaper-credit.cookie-settings{left:auto;right:20px}
    .cookie-settings-page{position:fixed;left:12px;bottom:12px;z-index:9998;padding:8px 10px;background:#172f40;color:#f2eedc;border:0;font:11px sans-serif;cursor:pointer}
    @media(max-width:760px){.cookie-note{left:10px;right:10px;bottom:calc(54px + env(safe-area-inset-bottom));width:auto}}
    @media print{.cookie-note,.cookie-settings-page{display:none}}`;

  function clearCookies(doc) {
    doc.cookie.split(';').map(part=>part.split('=')[0].trim()).filter(name=>name.startsWith('_ga')).forEach(name=>{
      for(const domain of ['','; domain=.tyler.center'])doc.cookie=`${name}=; Max-Age=0; path=/${domain}`;
    });
  }

  // Nothing from Google loads until a yes. The choice can be changed from Cookie settings.
  function askFirst(win,doc) {
    let setAllowed, note;
    const saved=()=>{try{return win.localStorage.getItem(CHOICE);}catch{return null;}};
    const apply=choice=>{
      if(choice==='granted') {
        if(setAllowed)setAllowed(true);else setAllowed=track(win,doc);
      } else if(setAllowed) {setAllowed(false);clearCookies(doc);}
    };
    const element=(tag,className,text)=>{
      const node=doc.createElement(tag);
      if(className)node.className=className;
      if(text)node.textContent=text;
      return node;
    };
    const ask=()=>{
      if(note)return;
      note=element('section','cookie-note');
      note.setAttribute('aria-label','Cookie choice');
      const text=element('p','','I use Google Analytics to count visits and see what gets read. It only runs if you say yes. ');
      const link=element('a','','How Google uses data');
      link.href='https://policies.google.com/technologies/partner-sites';link.target='_blank';link.rel='noopener';
      text.append(link);
      const buttons=element('div');
      for(const [choice,label] of [['granted','Allow'],['denied','No thanks']]) {
        const button=element('button','',label);button.type='button';button.dataset.consent=choice;
        button.addEventListener('click',()=>{
          try{win.localStorage.setItem(CHOICE,choice);}catch{ /* Asked again next visit. */ }
          note.remove();note=null;apply(choice);
        });
        buttons.append(button);
      }
      note.append(element('strong','','Cookies?'),text,buttons);
      doc.body.append(note);
    };

    doc.head.append(element('style','',STYLE));
    // A way back to the choice: on the wallpaper, in the mobile menu, and on ordinary pages.
    const settings=(parent,className,label)=>{
      if(!parent)return;
      const button=element('button',className,label);button.type='button';
      button.addEventListener('click',ask);
      parent.append(button);
    };
    if(doc.querySelector('#appWindow')) {
      settings(doc.body,'wallpaper-credit cookie-settings','Cookie settings');
      settings(doc.querySelector('.mobile-actions'),'','◍ \u00a0 Cookie settings');
    } else settings(doc.body,'cookie-settings-page','Cookie settings');

    if(saved())apply(saved());else ask();
  }

  function start(win,doc) {
    if(!shouldTrack(MEASUREMENT_ID,win.location.hostname,win.self!==win.top))return;
    if(needsConsent(win.Intl.DateTimeFormat().resolvedOptions().timeZone))askFirst(win,doc);
    else track(win,doc);
  }

  const api={shouldTrack,needsConsent,campaign,currentView};
  if(typeof module!=='undefined' && module.exports)module.exports=api;else start(root,root.document);
})(globalThis);
