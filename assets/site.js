const allowMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const siteHeader = document.querySelector('.site-header');

if (siteHeader) {
  // The contact strip scrolls away; its height tells the sticky header how far to tuck up.
  const strip = siteHeader.querySelector('.top-strip');
  const stripHeight = () => strip?.offsetHeight ?? 0;
  const measure = () => siteHeader.style.setProperty('--strip-height', `${stripHeight()}px`);
  const mark = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > stripHeight() + 8);

  measure();
  mark();
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', mark, { passive: true });
}

const mobileMenu = document.querySelector('.mobile-menu');

mobileMenu?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});

mobileMenu?.querySelector('nav').addEventListener('click', (event) => {
  if (event.target.closest('a')) mobileMenu.open = false;
});

document.addEventListener('pointerdown', (event) => {
  if (mobileMenu?.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
});

// Properties menu in the navbar: CSS opens it on hover; the arrow button opens it for keyboard and touch.
for (const group of document.querySelectorAll('.nav-group')) {
  const toggle = group.querySelector('.nav-toggle');
  const panel = group.querySelector('.nav-panel');
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Hide properties' : 'Show properties');
  };

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  group.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (panel.contains(document.activeElement)) toggle.focus();
    setOpen(false);
  });
  group.addEventListener('focusout', (event) => {
    if (!group.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!group.contains(event.target)) setOpen(false);
  });
}

const coverRooms = document.querySelector('[data-cover-rooms]');

if (coverRooms) {
  const slides = Array.from(document.querySelectorAll('#cover-slides .cover-image'));
  const rooms = Array.from(coverRooms.querySelectorAll('[data-room]'));
  let current = 0;

  // The later slides start as thumbnails and take their full photo once it is wanted.
  const loadSlide = (slide) => {
    if (!slide.dataset.src) return;
    slide.src = slide.dataset.src;
    delete slide.dataset.src;
  };

  const showSlide = (index) => {
    if (index === current) return;
    rooms[current].setAttribute('aria-pressed', 'false');
    slides[current].classList.remove('is-active');
    slides[current].setAttribute('aria-hidden', 'true');
    current = index;
    loadSlide(slides[current]);
    rooms[current].setAttribute('aria-pressed', 'true');
    slides[current].classList.add('is-active');
    slides[current].removeAttribute('aria-hidden');
  };

  rooms.forEach((room, index) => room.addEventListener('click', () => showSlide(index)));

  // The progress line under the current room doubles as the slideshow timer.
  coverRooms.addEventListener('animationend', (event) => {
    if (event.target.classList.contains('cover-progress')) showSlide((current + 1) % slides.length);
  });

  window.addEventListener('load', () => slides.forEach(loadSlide));

  if (allowMotion && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      coverRooms.toggleAttribute('data-autoplay', entry.isIntersecting);
    }, { threshold: 0.2 }).observe(document.querySelector('.home-cover'));
  }

  coverRooms.hidden = false;
}

// Property panels: the one under the pointer, or holding focus, opens.
for (const row of document.querySelectorAll('[data-estates]')) {
  const estates = Array.from(row.querySelectorAll('.estate'));
  const open = (estate) => {
    for (const item of estates) item.classList.toggle('is-active', item === estate);
  };

  for (const estate of estates) {
    estate.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') open(estate);
    });
    estate.addEventListener('focusin', () => open(estate));
  }
}

// Guest list: the row under the pointer, or holding focus, sets the photo beside it.
const hosts = document.querySelector('[data-hosts]');

if (hosts) {
  const items = Array.from(hosts.querySelectorAll('.host-item'));
  const photos = Array.from(hosts.querySelectorAll('.host-stage img'));
  const count = hosts.querySelector('.host-count');
  const pad = (number) => String(number).padStart(2, '0');

  const choose = (index) => {
    items.forEach((item, position) => item.classList.toggle('is-active', position === index));
    photos.forEach((photo, position) => photo.classList.toggle('is-active', position === index));
    if (count) count.textContent = `${pad(index + 1)} / ${pad(items.length)}`;
  };

  items.forEach((item, index) => {
    item.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') choose(index);
    });
    item.addEventListener('focusin', () => choose(index));
  });

  hosts.dataset.enhanced = '';
}

const photoDialog = document.querySelector('#photo-dialog');

if (typeof photoDialog?.showModal === 'function') {
  const title = photoDialog.querySelector('h2');
  const image = photoDialog.querySelector('img');
  const position = photoDialog.querySelector('.photo-position');
  const previous = photoDialog.querySelector('[data-previous]');
  const next = photoDialog.querySelector('[data-next]');
  let photos = [];
  let current = 0;
  let trigger;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    image.src = photos[current].src;
    image.alt = photos[current].alt;
    position.textContent = `Photo ${current + 1} of ${photos.length}`;
  }

  for (const gallery of document.querySelectorAll('[data-gallery]')) {
    const links = Array.from(gallery.querySelectorAll('[data-photo]'));
    const galleryPhotos = links.map((link) => ({ src: link.href, alt: link.querySelector('img').alt }));

    for (const [index, link] of links.entries()) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        photos = galleryPhotos;
        trigger = link;
        title.textContent = gallery.dataset.gallery;
        showPhoto(index);
        photoDialog.showModal();
      });
    }
  }

  previous.addEventListener('click', () => showPhoto(current - 1));
  next.addEventListener('click', () => showPhoto(current + 1));

  photoDialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  photoDialog.addEventListener('click', (event) => {
    if (event.target === photoDialog) photoDialog.close();
  });

  photoDialog.addEventListener('close', () => trigger?.focus());
}

const quoteForm = document.querySelector('#quote-form');

if (quoteForm) {
  const query = new URLSearchParams(window.location.search);
  const locationField = quoteForm.elements.namedItem('preferred-location');
  const checkIn = quoteForm.elements.namedItem('check-in');
  const checkOut = quoteForm.elements.namedItem('check-out');
  const email = document.querySelector('#contact-email').href;
  const whatsapp = document.querySelector('#contact-whatsapp').href;
  const purposes = new Map([
    ['corporate', 'Request a Corporate Quote'],
    ['contractor', 'Request a Contractor Quote'],
    ['availability', 'Request Property Availability'],
    ['relocation', 'Enquire About Relocation'],
    ['family', 'Enquire About a Family or Extended Stay'],
    ['healthcare', 'Enquire About a Healthcare or Professional Stay'],
    ['insurance', 'Enquire About Temporary Housing'],
  ]);
  const purpose = purposes.get(query.get('purpose'));
  const properties = new Map([
    ['two-bedroom-flat', 'Two-bedroom flat'],
    ['three-bedroom-apartment', 'Three-bedroom apartment'],
    ['three-bedroom-house', 'Three-bedroom house'],
    ['four-bedroom-house', 'Four-bedroom house'],
  ]);
  const property = properties.get(query.get('property'));
  const preferredLocation = query.get('location');

  if (purpose) document.querySelector('#quote-title').textContent = purpose;
  if (property) {
    const propertyNote = document.querySelector('#quote-property');
    propertyNote.textContent = property;
    propertyNote.hidden = false;
    locationField.disabled = true;
    locationField.closest('.form-field').hidden = true;
  } else if (Array.from(locationField.options).some((option) => option.value === preferredLocation)) {
    locationField.value = preferredLocation;
  }

  const londonDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const today = Object.fromEntries(londonDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  checkIn.min = `${today.year}-${today.month}-${today.day}`;

  function updateCheckOutLimit() {
    const earliestArrival = checkIn.valueAsNumber || Date.parse(checkIn.min);
    checkOut.min = new Date(earliestArrival + 86_400_000).toISOString().slice(0, 10);
    const datesOutOfOrder = checkIn.value && checkOut.value && checkOut.valueAsNumber <= checkIn.valueAsNumber;
    checkOut.setCustomValidity(datesOutOfOrder ? 'Choose a check-out date after check-in.' : '');
  }

  updateCheckOutLimit();
  checkIn.addEventListener('input', updateCheckOutLimit);
  checkOut.addEventListener('input', updateCheckOutLimit);

  const displayDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    updateCheckOutLimit();
    if (!quoteForm.reportValidity()) return;

    const details = new FormData(quoteForm);
    const subject = purpose || 'Buffalo Stays accommodation enquiry';
    const requirements = details.get('requirements').trim();
    const message = [
      'Hello Buffalo Stays,',
      '',
      'I’d like to enquire about accommodation.',
      ...(purpose ? [`Enquiry: ${purpose}`] : []),
      '',
      `Company or contact name: ${details.get('contact-name').trim()}`,
      property ? `Property: ${property}` : `Preferred location: ${locationField.selectedOptions[0].text}`,
      `Number of guests: ${details.get('guests')}`,
      `Check-in: ${displayDate.format(checkIn.valueAsNumber)}`,
      `Check-out: ${displayDate.format(checkOut.valueAsNumber)}`,
      ...(requirements ? [`Additional requirements: ${requirements}`] : []),
    ].join('\r\n');

    const body = encodeURIComponent(message);
    const destination = event.submitter?.value === 'email'
      ? `${email}?subject=${encodeURIComponent(subject)}&body=${body}`
      : `${whatsapp}?text=${body}`;

    window.location.assign(destination);
  });

  document.querySelector('#quote-fallback').hidden = true;
  quoteForm.hidden = false;
}

if (allowMotion && 'IntersectionObserver' in window) {
  const revealTargets = document.querySelectorAll([
    '.card-section-heading', '.split-heading > *', '.section-intro', '.section-action', '.welcome-copy', '.welcome-photos',
    '.estate-link', '.benefits-intro', '.benefit-item', '.host-item', '.host-stage', '.step', '.gallery-card',
    '.about-story > div:first-child', '.value', '.value-photo', '.guest-row', '.enquiry-inner', '.quote-panel',
    '.faq-layout > div:first-child', '.accordion details', '.stay-photo', '.stay-details', '.footer-main > *',
  ].join(','));

  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  for (const target of revealTargets) {
    // Siblings arrive one after another, so a row of cards reads left to right.
    const member = target.matches('.estate-link') ? target.parentElement : target;
    const position = Array.from(member.parentElement.children).indexOf(member);
    target.style.setProperty('--reveal-delay', `${Math.min(position, 5) * 90}ms`);
    // The photo collage choreographs its own pieces rather than fading in as one block.
    target.classList.add(target.matches('.welcome-photos') ? 'reveal-figure' : 'reveal');
    revealObserver.observe(target);
  }

  const figures = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      figures.unobserve(entry.target);
      const figure = entry.target;
      const total = Number(figure.textContent);
      const started = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - started) / 1400, 1);
        figure.textContent = Math.round(total * (1 - (1 - progress) ** 3));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });

  for (const figure of document.querySelectorAll('.portfolio-stats dt, .stat-row dt')) {
    if (/^\d+$/.test(figure.textContent.trim())) figures.observe(figure);
  }
}
