chrome.runtime.sendMessage('hide').then(enabled=>{
  if (!enabled) return;
  const style = document.createElement('style');
  style.textContent = `
    ins.adsbygoogle, [id^="div-gpt-ad-"], [id^="google_ads_iframe_"],
    [data-ad-slot], [data-ad-client^="ca-pub-"], .ad-slot, .ad-banner,
    .ad-container, .advertisement, .adsbygoogle, .ad-wrapper, .ad-unit,
    .ad-placeholder, .ad-leaderboard, .ad-sidebar, .sponsored-ads,
    [aria-label="Advertisement" i], iframe[src*="//ad.doubleclick.net/"],
    #ad_banner, #ad-container, #top-ad, #bottom-ad, #sidebar-ads,
    ytd-ad-slot-renderer, ytd-promoted-sparkles-web-renderer, ytd-display-ad-renderer,
    ytd-in-feed-ad-layout-renderer, ytd-promoted-video-renderer, shreddit-ad-post,
    [data-ad-unit], [data-ad-unit-id], [data-advertisement], [id^="ad-slot-"],
    .ad-box, .advertisement-container, .ads-container, .ad-slot-container,
    .ad-placement, .ad-leaderboard-container, .ad-break, .ad-rectangle,
    .OUTBRAIN, [id^="taboola-"] {display:none!important}
  `;
  if (document.documentElement) document.documentElement.append(style);
  else document.addEventListener('DOMContentLoaded',()=>document.documentElement.append(style),{once:true});
}).catch(()=>{});
