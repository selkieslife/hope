// GTM Custom JavaScript variable: "CJS - Sanitised location"
//
// Paste the function below as the variable body. It is used ONLY as the
// Google tag's configuration page_location, which covers the few hits GA4
// sends on its own (e.g. user_engagement). Every website event already
// carries its own sanitised page_location from lib/analytics/url.ts; this
// mirrors that allowlist in ES5, which GTM's Custom JavaScript requires.
//
// Keep the KEEP list identical to ATTRIBUTION_PARAMS + FUNCTIONAL_PARAMS in
// lib/analytics/url.ts. A unit test cannot reach GTM, so check it by hand
// whenever either list changes.
function () {
  var KEEP = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
    'utm_id', 'utm_source_platform', 'gclid', 'gbraid', 'wbraid', 'view'];
  var loc = window.location;
  var pairs = (loc.search || '').replace(/^\?/, '').split('&');
  var out = [];
  for (var k = 0; k < KEEP.length; k++) {
    for (var i = 0; i < pairs.length; i++) {
      var kv = pairs[i].split('=');
      if (decodeURIComponent(kv[0] || '') !== KEEP[k]) continue;
      var v = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
      var ok;
      if (KEEP[k] === 'view') ok = /^(country|craving)$/.test(v);
      else if (/^(gclid|gbraid|wbraid)$/.test(KEEP[k])) ok = /^[A-Za-z0-9_\-]{1,200}$/.test(v);
      else {
        v = v.replace(/^\s+|\s+$/g, '').toLowerCase();
        ok = /^[a-z0-9][a-z0-9_.\-]{0,99}$/.test(v) && v.indexOf('@') === -1 && !/\d{7,}/.test(v);
      }
      if (ok) { out.push(KEEP[k] + '=' + encodeURIComponent(v)); }
      break;
    }
  }
  return loc.protocol + '//' + loc.host.toLowerCase() + loc.pathname + (out.length ? '?' + out.join('&') : '');
}
