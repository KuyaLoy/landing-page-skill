import Script from 'next/script';

// Tracking from the environment, with the PHP landing boilerplate's names, each part only when its ID is set
// (nothing loads while they are empty). Read on the server at build time: set them where the build runs. GTM is the
// default: when GA4 or the Meta Pixel live inside the GTM container, leave their IDs empty here (else they count
// twice). One standard dataLayer, so Google Consent Mode works as Google documents it. The thank-you page's
// generate_lead goes to the dataLayer once (GTM's trigger); with GTM on the page that is all for Google (set the GA4
// conversion up in GTM), else it also goes to the GA4 property loaded here. The pixel loaded here gets
// fbq('trackSingle', its ID, 'Lead'), which no tag in GTM sees. Each snippet notes itself in window.kitwpDirect.
const safeId = (id: string | undefined) => (id && /^[A-Za-z0-9-]+$/.test(id) ? id : '');

export function AnalyticsHead() {
  const gtmId = safeId(process.env.GTM_ID);
  const ga4Id = safeId(process.env.GA4_ID);
  const pixelId = safeId(process.env.META_PIXEL_ID);
  return (
    <>
      {gtmId && (
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');window.kitwpDirect=window.kitwpDirect||{};window.kitwpDirect.gtm=true;`}
        </Script>
      )}
      {ga4Id && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga4Id}');window.kitwpDirect=window.kitwpDirect||{};window.kitwpDirect.gtag='${ga4Id}';`}
          </Script>
        </>
      )}
      {pixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');window.kitwpDirect=window.kitwpDirect||{};window.kitwpDirect.fbq='${pixelId}';`}
        </Script>
      )}
    </>
  );
}

export function AnalyticsNoScript() {
  const gtmId = safeId(process.env.GTM_ID);
  if (!gtmId) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
        title="Google Tag Manager"
      />
    </noscript>
  );
}
