const allowMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const siteHeader = document.querySelector('.site-header');

if (siteHeader) {
  const mark = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);

  mark();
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

// Phone action bar: slides up once the visitor has started down the page.
const dock = document.querySelector('.dock');

if (dock) {
  document.documentElement.classList.add('has-dock');
  const place = () => dock.classList.toggle('is-shown', window.scrollY > 260);
  place();
  window.addEventListener('scroll', place, { passive: true });
}

// Swipe rails: a bar under each scrolling row shows the position along it.
for (const rail of document.querySelectorAll('.estate-row, .host-list, .stay-tiles')) {
  const bar = document.createElement('div');
  bar.className = 'rail-bar';
  bar.setAttribute('aria-hidden', 'true');
  bar.append(document.createElement('i'));
  rail.after(bar);
  const update = () => {
    const range = rail.scrollWidth - rail.clientWidth;
    bar.hidden = range < 8;
    if (range >= 8) bar.style.setProperty('--p', Math.max(rail.clientWidth / rail.scrollWidth, (rail.scrollLeft + rail.clientWidth) / rail.scrollWidth).toFixed(3));
  };
  update();
  rail.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}
// end rails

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

  // Arrow buttons step through the photos in either direction.
  const arrows = document.querySelector('.cover-arrows');
  if (arrows) {
    arrows.querySelector('[data-cover-prev]').addEventListener('click', () => showSlide((current - 1 + slides.length) % slides.length));
    arrows.querySelector('[data-cover-next]').addEventListener('click', () => showSlide((current + 1) % slides.length));
    arrows.hidden = false;
  }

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
    ['corporate', 'Business and Corporate Enquiry'],
    ['contractor', 'Contractor Accommodation Enquiry'],
    ['availability', 'Ask About Availability'],
    ['relocation', 'Relocation and Temporary Housing Enquiry'],
    ['family', 'Family Stay Enquiry'],
    ['long-stay', 'Request a Long-Stay Quote'],
    ['personalised-quote', 'Request Your Personalised Quote'],
  ]);
  const purpose = purposes.get(query.get('purpose'));
  const properties = new Map([
    ['camberley-2-bed-condo', 'Two-bedroom apartment with four beds, Camberley'],
    ['camberley-4-bed-home', 'Four-bedroom home with gardens, Camberley'],
    ['camberley-3-bed-garden-home', 'Three-bedroom home with garden and parking, Camberley'],
    ['camberley-contractor-2-bed', 'Contractor-friendly two-bedroom property, Camberley'],
    ['camberley-2-bed-house', 'Two-bedroom house with garden view, Camberley'],
    ['camberley-2-bed-apartment', 'Two-bedroom apartment with its own front door, Camberley'],
    ['camberley-town-centre-flat', 'Two-bedroom flat in central Camberley, Camberley'],
    ['aldershot-3-bed-home', 'Three-bedroom home in Aldershot, Aldershot'],
    ['aldershot-terrace-apartment', 'Three-bedroom apartment with terrace, Aldershot'],
    ['aldershot-town-centre-apartment', 'Town-centre apartment with EV charging, Aldershot'],
    ['didcot-2-bed-flexible-apartment', 'Stylish two-bedroom apartment, Didcot'],
    ['didcot-country-house', 'Five-bedroom country house, Didcot'],
    ['didcot-victorian-driveway-home', 'Victorian home with large driveway, Didcot'],
    ['didcot-new-build-garden-home', 'New-build two-bedroom home with garden, Didcot'],
    ['didcot-3-bed-garden-porch-home', 'Three-bedroom home with garden and porch, Didcot'],
    ['didcot-3-bed-apartment', 'Three-bedroom apartment for groups, Didcot'],
    ['uxbridge-3-bed-townhouse', 'Three-bedroom townhouse with balcony, Uxbridge'],
    ['uxbridge-2-bed-family-apartment', 'Two-bedroom apartment for up to seven, Uxbridge'],
    ['uxbridge-park-facing-flat', 'Park-facing flat with free parking, Uxbridge'],
    ['uxbridge-2-bed-2-bath-apartment', 'Two-bedroom, two-bathroom apartment, Uxbridge'],
    ['hayes-3-bed-home', 'Three-bedroom home near Heathrow, Hayes'],
    ['hayes-2-bed-apartment', 'Two-bedroom apartment near Heathrow, Hayes'],
    ['hayes-1-bed-apartment', 'One-bedroom apartment by Hayes station, Hayes'],
    ['northolt-6-bed-ensuite-home', 'Six-bedroom all en-suite home, Northolt'],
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
      ...(details.get('bedrooms') ? [`Bedrooms required: ${details.get('bedrooms')}`] : []),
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
    '.estate-link', '.benefits-intro', '.benefit-item', '.host-item', '.host-stage', '.gallery-card', '.statement-layout > *', '.stat-row',
    '.amenity-layout > *', '.photo-band-copy', '.offer > *', '.place-grid > li', '.place-row', '.journal-card', '.info-card', '.jump-list', '.amenity-note', '.stay-tiles > li', '.mosaic-item', '.glance > *', '.belong > *', '.region-grid > li', '.town-heading', '.town-heading', '.town-heading', '.town-heading', '.story-collage figure', '.story-copy', '.who-photo', '.who-list > li', '.about-motto',
    '.about-story > div:first-child', '.value', '.value-photo', '.guest-row', '.enquiry-inner', '.quote-panel',
    '.faq-layout > div:first-child', '.accordion details', '.stay-photo', '.stay-details', '.footer-main > *',
  ].join(','));

  // Headlines: wrap each word so it can rise out of its own line.
  const headlines = document.querySelectorAll('.cover-title, .page-title, .section-title, .statement-lead, .value h2');
  for (const headline of headlines) {
    if (headline.children.length) continue;
    const words = headline.textContent.trim().split(/\s+/);
    headline.setAttribute('aria-label', headline.textContent.trim());
    headline.textContent = '';
    words.forEach((word, index) => {
      const outer = document.createElement('span');
      const inner = document.createElement('span');
      outer.className = 'word';
      outer.setAttribute('aria-hidden', 'true');
      outer.style.setProperty('--w', index);
      inner.textContent = word;
      outer.append(inner);
      headline.append(outer, ' ');
    });
    headline.classList.add('split-words');
  }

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

  // Pieces with their own choreography: headlines, heading rules, cell grids and photos.
  const staged = [
    ['.split-words', ''], ['.split-heading', 'rule-draw'], ['.spec-grid, .amenity-grid, .chip-list', 'cascade'],
    ['.value-photo, .journal-card .gallery-cover, .gallery-card .gallery-cover, .stay-photo .gallery-cover', 'reveal-photo'],
  ];
  for (const [selector, name] of staged) {
    for (const piece of document.querySelectorAll(selector)) {
      if (name) piece.classList.add(name);
      Array.from(piece.children).forEach((child, index) => child.style.setProperty('--n', index));
      revealObserver.observe(piece);
    }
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

  for (const figure of document.querySelectorAll('.portfolio-stats dt, .stat-row dt, .glance-figure')) {
    if (/^\d+$/.test(figure.textContent.trim())) figures.observe(figure);
  }
}

// Contact map: lays out OpenStreetMap tiles to fit our towns, then places a marker on each.
const areaMap = document.querySelector('[data-area-map]');

if (areaMap) {
  const tiles = areaMap.querySelector('.area-map-tiles');
  const pins = Array.from(areaMap.querySelectorAll('.area-pin'));
  // Web Mercator position of a point, as a fraction of the whole world map.
  const project = (lat, lon) => {
    const sine = Math.sin((lat * Math.PI) / 180);
    return [(lon + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)];
  };
  const points = pins.map((pin) => project(Number(pin.dataset.lat), Number(pin.dataset.lon)));
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];

  const draw = () => {
    const width = areaMap.clientWidth;
    const height = areaMap.clientHeight;
    if (!width) return;
    // World width in screen pixels that keeps every town, and its label, inside the frame.
    const world = Math.min((width - Math.min(180, width * 0.3)) / (Math.max(...xs) - Math.min(...xs)), (height - 160) / (Math.max(...ys) - Math.min(...ys)));
    const zoom = Math.max(0, Math.round(Math.log2(world / 256)));
    const size = world / 2 ** zoom;
    const left = centre[0] * world - width / 2;
    const top = centre[1] * world - height / 2;
    const images = [];
    for (let x = Math.floor(left / size); x * size < left + width; x += 1) {
      for (let y = Math.floor(top / size); y * size < top + height; y += 1) {
        const image = new Image();
        image.alt = '';
        image.loading = 'lazy';
        image.src = `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
        image.style.cssText = `left:${x * size - left}px;top:${y * size - top}px;width:${size + 1}px;height:${size + 1}px`;
        images.push(image);
      }
    }
    tiles.replaceChildren(...images);
    pins.forEach((pin, index) => {
      pin.style.translate = `${points[index][0] * world - left}px ${points[index][1] * world - top}px`;
    });
  };

  let resizeTimer;
  draw();
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(draw, 200);
  });
}
