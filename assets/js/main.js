/* ==========================================================================
   Santa Yallah — script commun (FR + EN), sans dépendance.
   La langue des messages est lue sur <html lang="…">.
   Sans JavaScript, le site reste entièrement lisible : ce fichier ne fait
   qu'ajouter des améliorations (menu mobile, frise, lightbox, formulaire…).
   ========================================================================== */
(function () {
  'use strict';

  window.SantaYallah = true; // signale au <head> que le script est bien chargé

  var root = document.documentElement;
  var lang = (root.getAttribute('lang') || 'fr').toLowerCase().indexOf('en') === 0 ? 'en' : 'fr';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Textes de l'interface ---------- */
  var STRINGS = {
    fr: {
      menuOpen: 'Ouvrir le menu',
      menuClose: 'Fermer le menu',
      photoCount: 'Photo {i} sur {n}',
      nameRequired: 'Indiquez votre nom.',
      nameShort: 'Votre nom doit contenir au moins 2 caractères.',
      emailRequired: 'Indiquez votre adresse email.',
      emailInvalid: 'Cette adresse email ne semble pas valide. Exemple : nom@domaine.com',
      phoneInvalid: "Ce numéro ne semble pas valide. Utilisez des chiffres, des espaces et l'indicatif du pays si besoin, ex. +221 77 000 00 00",
      typeRequired: 'Choisissez un type de demande.',
      messageRequired: 'Écrivez votre message.',
      messageShort: 'Votre message est un peu court : 10 caractères minimum.',
      formErrorOne: 'Le formulaire contient 1 erreur. Corrigez le champ signalé.',
      formErrorMany: 'Le formulaire contient {n} erreurs. Corrigez les champs signalés.',
      subjectPrefix: '[Site web]',
      labelName: 'Nom',
      labelEmail: 'Email',
      labelPhone: 'Téléphone',
      labelType: 'Type de demande',
      labelMessage: 'Message',
      separator: ' : ',
      notProvided: 'Non renseigné',
      signature: 'Message préparé avec le formulaire de contact du site Santa Yallah (version française).',
      to: 'À',
      subject: 'Objet',
      copied: 'Message copié. Collez-le dans un email adressé à {email}.',
      copyFailed: 'La copie automatique a échoué : sélectionnez le texte ci-dessous, puis copiez-le.'
    },
    en: {
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
      photoCount: 'Photo {i} of {n}',
      nameRequired: 'Please enter your name.',
      nameShort: 'Your name must be at least 2 characters long.',
      emailRequired: 'Please enter your email address.',
      emailInvalid: 'This email address does not look valid. Example: name@domain.com',
      phoneInvalid: 'This number does not look valid. Use digits, spaces and a country code if needed, e.g. +221 77 000 00 00',
      typeRequired: 'Please choose a type of enquiry.',
      messageRequired: 'Please write your message.',
      messageShort: 'Your message is a little short: 10 characters minimum.',
      formErrorOne: 'The form contains 1 error. Please correct the highlighted field.',
      formErrorMany: 'The form contains {n} errors. Please correct the highlighted fields.',
      subjectPrefix: '[Website]',
      labelName: 'Name',
      labelEmail: 'Email',
      labelPhone: 'Phone',
      labelType: 'Type of enquiry',
      labelMessage: 'Message',
      separator: ': ',
      notProvided: 'Not provided',
      signature: 'Message prepared with the contact form on the Santa Yallah website (English version).',
      to: 'To',
      subject: 'Subject',
      copied: 'Message copied. Paste it into an email to {email}.',
      copyFailed: 'Automatic copy failed: select the text below, then copy it.'
    }
  };

  function t(key, vars) {
    var str = STRINGS[lang][key] || STRINGS.fr[key] || key;
    if (vars) {
      str = str.replace(/\{(\w+)\}/g, function (match, name) {
        return name in vars ? vars[name] : match;
      });
    }
    return str;
  }

  function $(selector, scope) { return (scope || document).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }

  function scrollBehavior() { return reduceMotion.matches ? 'auto' : 'smooth'; }

  /* Balayage du doigt (ou stylet) : appelle onSwipe(-1 | 1). */
  function onSwipe(element, callback) {
    var startX = null;
    var startY = 0;
    element.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse') return;
      startX = event.clientX;
      startY = event.clientY;
    });
    element.addEventListener('pointerup', function (event) {
      if (startX === null) return;
      var dx = event.clientX - startX;
      var dy = event.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        callback(dx < 0 ? 1 : -1);
      }
    });
    element.addEventListener('pointercancel', function () { startX = null; });
  }

  /* ======================================================================
     Menu mobile (sous 900 px)
     ====================================================================== */
  function initNav() {
    var toggle = $('[data-nav-toggle]');
    var nav = $('[data-nav]');
    var label = $('[data-nav-toggle-label]');
    if (!toggle || !nav) return;
    var mobile = window.matchMedia('(max-width: 899.98px)');

    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }

    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      root.classList.toggle('is-locked', open);
      if (label) label.textContent = open ? t('menuClose') : t('menuOpen');
      if (!open && returnFocus) toggle.focus();
    }

    toggle.addEventListener('click', function () { setOpen(!isOpen()); });

    nav.addEventListener('click', function (event) {
      if (isOpen() && event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) setOpen(false, true);
    });

    document.addEventListener('click', function (event) {
      if (isOpen() && !nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });

    var onChange = function (event) { if (!event.matches && isOpen()) setOpen(false); };
    if (mobile.addEventListener) mobile.addEventListener('change', onChange);
    else if (mobile.addListener) mobile.addListener(onChange);
  }

  /* ======================================================================
     Section en cours dans le menu
     ====================================================================== */
  var sections = [];

  function currentSection() {
    var line = window.innerHeight * 0.45;
    for (var i = 0; i < sections.length; i++) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) return sections[i];
    }
    return null;
  }

  function initActiveSection() {
    sections = $$('main section[id]');
    var links = $$('.nav-links a[href^="#"]');
    var byId = {};
    links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });
    if (!('IntersectionObserver' in window)) return;

    function setCurrent(id) {
      links.forEach(function (link) { link.removeAttribute('aria-current'); });
      if (byId[id]) byId[id].setAttribute('aria-current', 'true');
    }

    // Section qui traverse le milieu de l'écran ; aucune quand on est dans le pied de page.
    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      var current = null;
      for (var i = 0; i < sections.length; i++) {
        if (visible[sections[i].id]) { current = sections[i].id; break; }
      }
      setCurrent(current);
    }, { rootMargin: '-45% 0px -54% 0px' });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ======================================================================
     Lien FR | EN : garde la section en cours
     ====================================================================== */
  function initLangSwitch() {
    $$('[data-lang-switch]').forEach(function (link) {
      var base = link.getAttribute('href').split('#')[0];
      link.addEventListener('click', function () {
        var section = currentSection();
        var target = section && !section.classList.contains('hero') ? section.getAttribute('data-alt') : '';
        link.setAttribute('href', target ? base + '#' + target : base);
      });
    });
  }

  /* ======================================================================
     Apparitions douces au défilement
     ====================================================================== */
  function initReveal() {
    $$('[data-reveal-group]').forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, index) {
        child.style.setProperty('--rd', Math.min(index, 6) * 80 + 'ms');
      });
    });
    var items = $$('[data-reveal], [data-reveal-group]');

    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      items.forEach(function (item) { item.classList.add('is-in'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (item) { observer.observe(item); });
  }

  /* ======================================================================
     Frise « Du vitroplant au marché »
     ====================================================================== */
  function initTimeline() {
    var timeline = $('[data-timeline]');
    if (!timeline) return;
    var nav = $('.tl-nav', timeline);
    var tablist = $('[role="tablist"]', timeline);
    var tabs = $$('[role="tab"]', timeline);
    var list = $('.tl-panels', timeline);
    var items = $$('.tl-step', timeline);   // <li> de la liste
    var panels = $$('.tl-panel', timeline); // contenu de chaque étape
    var stage = $('.tl-stage', timeline);
    var controls = $('.tl-controls', timeline);
    var prev = $('[data-tl-prev]', timeline);
    var next = $('[data-tl-next]', timeline);
    var bar = $('.tl-progress span', timeline);
    if (!nav || !tablist || !tabs.length || tabs.length !== panels.length || items.length !== panels.length) return;

    var count = panels.length;
    var current = -1;

    timeline.classList.add('is-enhanced');
    nav.hidden = false;
    controls.hidden = false;
    list.setAttribute('role', 'none');
    items.forEach(function (item) { item.setAttribute('role', 'none'); });
    panels.forEach(function (panel, index) {
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabs[index].id);
      panel.tabIndex = 0;
    });

    function centerTab(tab, behavior) {
      if (nav.scrollWidth <= nav.clientWidth) return;
      var navRect = nav.getBoundingClientRect();
      var tabRect = tab.getBoundingClientRect();
      var delta = (tabRect.left + tabRect.width / 2) - (navRect.left + navRect.width / 2);
      nav.scrollBy({ left: delta, behavior: behavior || scrollBehavior() });
    }

    // initial = true au chargement : aucune mesure de mise en page,
    // aucun préchargement (la frise est loin sous la ligne de flottaison).
    function select(index, focusTab, initial) {
      index = Math.max(0, Math.min(count - 1, index));
      if (index !== current) {
        current = index;
        tabs.forEach(function (tab, k) {
          var selected = k === index;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
          tab.classList.toggle('is-done', k < index);
        });
        items.forEach(function (item, k) { item.hidden = k !== index; });
        if (bar) bar.style.setProperty('--p', count > 1 ? index / (count - 1) : 1);
        prev.disabled = index === 0;
        next.disabled = index === count - 1;
        if (!initial) {
          // Précharge les photos des étapes voisines.
          [index - 1, index + 1].forEach(function (k) {
            var img = panels[k] && $('img', panels[k]);
            if (img) img.loading = 'eager';
          });
          centerTab(tabs[index]);
        }
      }
      if (focusTab) tabs[index].focus({ preventScroll: true });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { select(index); });
    });

    tablist.addEventListener('keydown', function (event) {
      var target = null;
      switch (event.key) {
        case 'ArrowRight': target = current + 1; break;
        case 'ArrowLeft': target = current - 1; break;
        case 'Home': target = 0; break;
        case 'End': target = count - 1; break;
        default: return;
      }
      event.preventDefault();
      select(target, true);
    });

    // Flèches du clavier aussi quand le panneau a le focus.
    stage.addEventListener('keydown', function (event) {
      if (!event.target.matches('[role="tabpanel"]')) return;
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      select(current + (event.key === 'ArrowRight' ? 1 : -1));
      panels[current].focus({ preventScroll: true });
    });

    prev.addEventListener('click', function () {
      select(current - 1);
      if (prev.disabled) next.focus();
    });
    next.addEventListener('click', function () {
      select(current + 1);
      if (next.disabled) prev.focus();
    });

    onSwipe(stage, function (direction) { select(current + direction); });

    // Ouverture directe d'une étape : …#etape-5 ou …#step-5
    var start = 0;
    if (location.hash) {
      panels.forEach(function (panel, index) { if ('#' + panel.id === location.hash) start = index; });
    }
    select(start, false, true);
    if (start) {
      window.requestAnimationFrame(function () { centerTab(tabs[start], 'auto'); });
    }
  }

  /* ======================================================================
     Galerie + lightbox (<dialog>)
     ====================================================================== */
  function initGallery() {
    var dialog = $('[data-lightbox]');
    // Seules les vignettes qui contiennent une vraie photo s'agrandissent
    // (les emplacements en attente ne sont pas des liens).
    var links = $$('[data-gallery] a.g-link').filter(function (link) { return $('img', link); });
    if (!dialog || !links.length || typeof dialog.showModal !== 'function') return;

    var figure = $('[data-lb-figure]', dialog);
    var caption = $('[data-lb-caption]', dialog);
    var counter = $('[data-lb-count]', dialog);
    var btnClose = $('[data-lb-close]', dialog);
    var btnPrev = $('[data-lb-prev]', dialog);
    var btnNext = $('[data-lb-next]', dialog);
    // Une seule photo : pas de navigation précédent / suivant.
    var single = links.length < 2;
    btnPrev.hidden = single;
    btnNext.hidden = single;
    var focusables = single ? [btnClose] : [btnClose, btnPrev, btnNext];

    var img = document.createElement('img'); // ajoutée à la première ouverture
    img.className = 'lb-img';
    img.decoding = 'async';
    img.draggable = false;

    var items = links.map(function (link) {
      var thumb = $('img', link);
      var cap = link.closest('figure') && $('figcaption', link.closest('figure'));
      return {
        src: link.getAttribute('href'),
        srcset: thumb.getAttribute('srcset'),
        alt: thumb.getAttribute('alt') || '',
        width: thumb.getAttribute('width'),
        height: thumb.getAttribute('height'),
        caption: cap ? cap.textContent.trim() : ''
      };
    });

    var index = 0;
    var trigger = null;

    function show(i) {
      index = (i + items.length) % items.length;
      var item = items[index];
      img.width = item.width;
      img.height = item.height;
      img.sizes = '(min-width: 1400px) 1400px, 100vw';
      img.srcset = item.srcset;
      img.src = item.src;
      img.alt = item.alt;
      if (!img.parentNode) figure.insertBefore(img, caption);
      caption.textContent = item.caption;
      counter.textContent = t('photoCount', { i: index + 1, n: items.length });
    }

    function open(i, from) {
      trigger = from;
      show(i);
      dialog.showModal();
      root.classList.add('is-locked');
      btnClose.focus();
    }

    links.forEach(function (link, i) {
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(i, link);
      });
    });

    btnClose.addEventListener('click', function () { dialog.close(); });
    btnPrev.addEventListener('click', function () { show(index - 1); });
    btnNext.addEventListener('click', function () { show(index + 1); });

    dialog.addEventListener('close', function () {
      root.classList.remove('is-locked');
      if (trigger) trigger.focus();
    });

    // Clic en dehors de la photo et des boutons : fermeture.
    dialog.addEventListener('click', function (event) {
      var target = event.target;
      if (target === dialog || target === figure || target.classList.contains('lb-inner')) dialog.close();
    });

    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
      else if (event.key === 'Tab') {
        // Focus piégé dans la lightbox.
        var position = focusables.indexOf(document.activeElement);
        var last = focusables.length - 1;
        if (position === -1) { event.preventDefault(); btnClose.focus(); }
        else if (event.shiftKey && position === 0) { event.preventDefault(); focusables[last].focus(); }
        else if (!event.shiftKey && position === last) { event.preventDefault(); focusables[0].focus(); }
      }
    });

    onSwipe(figure, function (direction) { show(index + direction); });
  }

  /* ======================================================================
     Formulaire de contact → lien mailto
     ====================================================================== */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\+?[\d\s().\-]+$/;

  function initForm() {
    var form = $('[data-contact-form]');
    if (!form) return;
    form.noValidate = true;

    var recipient = form.getAttribute('data-email');
    var fields = {
      name: $('#f-name', form),
      email: $('#f-email', form),
      phone: $('#f-phone', form),
      type: $('#f-type', form),
      message: $('#f-message', form)
    };
    var keys = Object.keys(fields);
    // La validation est faite ici : on évite que le navigateur annonce
    // les champs vides comme « invalides » avant toute saisie.
    keys.forEach(function (key) {
      if (fields[key].required) {
        fields[key].required = false;
        fields[key].setAttribute('aria-required', 'true');
      }
    });
    var status = $('[data-form-status]', form);
    var confirmBox = $('[data-form-confirm]', form);
    var mailtoLink = $('[data-mailto]', form);
    var copyButton = $('[data-copy]', form);
    var copyText = $('[data-copy-text]', form);
    var feedback = $('[data-copy-feedback]', form);
    var submitted = false;

    var rules = {
      name: function (value) {
        if (!value) return t('nameRequired');
        if (value.length < 2) return t('nameShort');
        return '';
      },
      email: function (value) {
        if (!value) return t('emailRequired');
        if (!EMAIL_RE.test(value)) return t('emailInvalid');
        return '';
      },
      phone: function (value) {
        if (!value) return '';
        var digits = value.replace(/\D/g, '').length;
        if (!PHONE_RE.test(value) || digits < 8 || digits > 15) return t('phoneInvalid');
        return '';
      },
      type: function (value) { return value ? '' : t('typeRequired'); },
      message: function (value) {
        if (!value) return t('messageRequired');
        if (value.length < 10) return t('messageShort');
        return '';
      }
    };

    function check(key) {
      var input = fields[key];
      var message = rules[key](input.value.trim());
      var error = document.getElementById(input.id + '-error');
      if (error) error.textContent = message;
      input.closest('.field').classList.toggle('has-error', Boolean(message));
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      return !message;
    }

    keys.forEach(function (key) {
      var input = fields[key];
      input.addEventListener('blur', function () {
        if (submitted || input.value.trim()) check(key);
      });
      input.addEventListener(key === 'type' ? 'change' : 'input', function () {
        if (input.closest('.field').classList.contains('has-error')) check(key);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submitted = true;

      var invalid = keys.filter(function (key) { return !check(key); });
      if (invalid.length) {
        confirmBox.hidden = true;
        status.textContent = invalid.length === 1 ? t('formErrorOne') : t('formErrorMany', { n: invalid.length });
        fields[invalid[0]].focus();
        return;
      }
      status.textContent = '';

      var sep = t('separator');
      var name = fields.name.value.trim();
      var typeLabel = fields.type.options[fields.type.selectedIndex].text.trim();
      var subject = t('subjectPrefix') + ' ' + typeLabel + ' – ' + name;
      var lines = [
        t('labelName') + sep + name,
        t('labelEmail') + sep + fields.email.value.trim(),
        t('labelPhone') + sep + (fields.phone.value.trim() || t('notProvided')),
        t('labelType') + sep + typeLabel,
        '',
        t('labelMessage') + sep.replace(/\s+$/, ''),
        fields.message.value.trim(),
        '',
        '--',
        t('signature')
      ];
      var body = lines.join('\n').replace(/\r?\n/g, '\r\n'); // retours à la ligne standard des emails
      var href = 'mailto:' + recipient +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      mailtoLink.setAttribute('href', href);
      copyText.value = t('to') + sep + recipient + '\n' + t('subject') + sep + subject + '\n\n' + lines.join('\n');
      copyText.hidden = true;
      feedback.textContent = '';
      confirmBox.hidden = false;
      confirmBox.focus();

      window.location.href = href;
    });

    copyButton.addEventListener('click', function () {
      var text = copyText.value;
      function done() { feedback.textContent = t('copied', { email: recipient }); }
      function fallback() {
        copyText.hidden = false;
        copyText.focus();
        copyText.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
        feedback.textContent = ok ? t('copied', { email: recipient }) : t('copyFailed');
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- Lancement : une erreur dans un module n'arrête pas les autres ---------- */
  [initNav, initActiveSection, initLangSwitch, initReveal, initTimeline, initGallery, initForm]
    .forEach(function (init) {
      try { init(); } catch (error) { if (window.console) console.error(error); }
    });
})();
