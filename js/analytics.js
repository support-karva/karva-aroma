/* Google Analytics (GA4) for the Karva site.
   Counts visits, plus the clicks that matter to a restaurant:
   calls, directions, order, reserve, Text/Email booking requests, plus which dishes and menu sections
   people look at. On this computer (localhost) nothing is sent; events are only printed for testing. */
(function () {
  var ID = 'G-CSD251815N';
  var host = location.hostname;
  var local = host === 'localhost' || host === '127.0.0.1' || host === '' || location.protocol === 'file:';
  var gtag;
  if (local) {
    // testing on this computer: print what would be sent, send nothing
    gtag = function () { (window.__gaTest = window.__gaTest || []).push([].slice.call(arguments)); console.info('[GA test]', [].slice.call(arguments)); };
  } else {
    window.dataLayer = window.dataLayer || [];
    gtag = function () { dataLayer.push(arguments); };
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  // Menu: which dish a visitor opens to read about (name + menu section)
  addEventListener('karva:dish', function (e) {
    var d = e.detail || {};
    gtag('event', 'dish_view', { dish_name: d.name, menu_section: d.section, page: location.pathname });
  });

  // Menu: which sections people actually scroll to and read (counted once per visit to the page)
  function sectionName(sec) {
    var h = sec.querySelector('h2');
    return h ? h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) : sec.id;
  }
  function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (!en.isIntersecting || seen[en.target.id]) return;
        seen[en.target.id] = 1;
        io.unobserve(en.target);
        gtag('event', 'menu_section_view', { menu_section: sectionName(en.target), page: location.pathname });
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });   // counted when the section reaches the middle of the screen
    [].forEach.call(document.querySelectorAll('[data-sec][id]'), function (s) { io.observe(s); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchSections); else watchSections();

  // one listener for the whole page: find the link that was clicked and name the action
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var name = null;
    var act = a.getAttribute('data-act');
    if (a.closest('[data-chips]')) {                                     // menu: tapped a section button (Chaat, Biryani...)
      gtag('event', 'menu_section_click', { menu_section: (a.textContent || '').trim().slice(0, 40), page: location.pathname });
      return;
    }
    if (a.hasAttribute('data-reserve')) name = 'reserve_click';          // opens the booking form
    else if (act === 'sms') name = 'reserve_text';                        // booking form: Text the details
    else if (act === 'mail') name = 'reserve_email';                      // booking form: Email the details
    else if (href.indexOf('tel:') === 0) name = 'call_click';
    else if (href.indexOf('mailto:') === 0) name = 'email_click';
    else if (href.indexOf('google.com/maps') > -1) name = 'directions_click';
    else if (href.indexOf('instagram.com') > -1) name = 'instagram_click';
    else if (href.indexOf('facebook.com') > -1) name = 'facebook_click';
    else if (/(^|\/)order\.html/.test(href)) name = 'order_click';
    else if (/(^|\/)table\.html/.test(href)) name = 'reserve_click';
    if (name) gtag('event', name, { link_text: (a.textContent || '').trim().slice(0, 60), page: location.pathname });
  }, true);
})();
