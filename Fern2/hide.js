const style = document.createElement('style');
style.setAttribute('data-fern', 'ads');
if (document.documentElement) document.documentElement.append(style);
else document.addEventListener('DOMContentLoaded', () => document.documentElement.append(style), {once:true});

const adSelectors = `
  ins.adsbygoogle, [id^="div-gpt-ad-"], [id^="google_ads_iframe_"],
  [data-ad-slot], [data-ad-client^="ca-pub-"], .ad-slot, .ad-banner,
  .ad-container, .advertisement, .adsbygoogle, .ad-wrapper, .ad-unit,
  .ad-placeholder, .ad-leaderboard, .ad-sidebar, .sponsored-ads,
  [aria-label="Advertisement" i], iframe[src*="//ad.doubleclick.net/"],
  #ad_banner, #ad-container, #top-ad, #bottom-ad, #sidebar-ads,
  ytd-ad-slot-renderer, ytd-promoted-sparkles-web-renderer, ytd-display-ad-renderer,
  ytd-in-feed-ad-layout-renderer, ytd-promoted-video-renderer, shreddit-ad-post,
  ytd-rich-item-renderer[is-ad], ytd-video-renderer[is-ad],
  [data-ad-unit], [data-ad-unit-id], [data-advertisement], [id^="ad-slot-"],
  .ad-box, .advertisement-container, .ads-container, .ad-slot-container,
  .ad-placement, .ad-leaderboard-container, .ad-break, .ad-rectangle,
  .ad-container-wrapper, .ad-slot-wrapper, .advertisement-wrapper,
  .ad-mpu, .ad-skyscraper, .banner-ad-container, .sticky-ad-container,
  [data-ad-placement], [data-ad-slot-id], [data-google-query-id],
  [id^="gpt-ad-"], [id^="ad_unit_"], [id^="ad-placement-"],
  [aria-label="Advertisements" i], iframe[title="Advertisement" i],
  .OUTBRAIN, [id^="taboola-"] {display:none!important}
`;

function readSettings(){
  return chrome.runtime.sendMessage({type:'pageSettings'}).catch(()=>null);
}
let pageSettings=readSettings();
async function applyCosmetics(request){
  const settings=await request;
  if(request===pageSettings) style.textContent=settings?.hideAds ? adSelectors : '';
}
applyCosmetics(pageSettings);
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type!=='cosmeticChanged') return;
  pageSettings=readSettings();
  applyCosmetics(pageSettings).then(()=>reply(true));
  return true;
});
