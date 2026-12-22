/* Google Analytics (GA4). Paste the web stream's Measurement ID below to turn tracking on.
   The site is one page with desktop-style windows, so each window/channel a visitor opens
   is reported as its own page view (/view/read-later, /view/email, ...). */
(function(root) {
  const MEASUREMENT_ID='';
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

  function start(win,doc) {
    if(!shouldTrack(MEASUREMENT_ID,win.location.hostname,win.self!==win.top))return;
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
    if(!onDesktop){gtag('event','page_view');return;}

    let lastPath='', timer;
    const read=()=>{
      const id=typeof activeChannel==='undefined'?'home':activeChannel;
      return currentView(doc,id,typeof channelMeta==='function'?channelMeta(id)?.title:undefined);
    };
    const update=()=>{
      // Switch off immediately, before a click on a saved link can be measured.
      win[`ga-disable-${MEASUREMENT_ID}`]=!!read()?.private;
      clearTimeout(timer);
      timer=setTimeout(()=>{
        const view=read();
        if(!view || view.private || view.path===lastPath)return;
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
  }

  const api={shouldTrack,campaign,currentView};
  if(typeof module!=='undefined' && module.exports)module.exports=api;else start(root,root.document);
})(globalThis);
