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

const coverRooms = document.querySelector('[data-cover-rooms]');

if (coverRooms) {
  const coverImage = document.querySelector('#cover-image');
  const initialSources = coverImage.getAttribute('srcset');
  const firstRoom = coverRooms.querySelector('[aria-pressed="true"]');
  let selectedRoom = firstRoom;

  coverRooms.addEventListener('click', (event) => {
    const room = event.target.closest('[data-room-photo]');
    if (!room || room === selectedRoom) return;

    selectedRoom.setAttribute('aria-pressed', 'false');
    room.setAttribute('aria-pressed', 'true');
    selectedRoom = room;
    coverImage.src = `assets/images/${room.dataset.roomPhoto}.webp`;
    coverImage.alt = room.dataset.roomAlt;

    if (room === firstRoom) {
      coverImage.setAttribute('srcset', initialSources);
    } else {
      coverImage.removeAttribute('srcset');
    }
  });

  coverRooms.hidden = false;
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

const allowMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (allowMotion && 'IntersectionObserver' in window) {
  const revealTargets = document.querySelectorAll([
    '.card-section-heading', '.section-intro', '.section-action', '.welcome-copy', '.welcome-photos',
    '.property-card', '.gallery-card', '.benefit-item', '.guest-grid > li', '.about-hero-layout',
    '.about-story > div:first-child', '.about-panel', '.enquiry-inner > *', '.quote-panel',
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
    const position = Array.from(target.parentElement.children).indexOf(target);
    target.style.setProperty('--reveal-delay', `${Math.min(position, 5) * 90}ms`);
    target.classList.add('reveal');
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
        const progress = Math.min((now - started) / 1200, 1);
        figure.textContent = Math.round(total * (1 - (1 - progress) ** 3));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });

  for (const figure of document.querySelectorAll('.portfolio-stats dt')) {
    if (/^\d+$/.test(figure.textContent.trim())) figures.observe(figure);
  }
}

if (allowMotion && coverRooms) {
  const coverImage = document.querySelector('#cover-image');
  coverRooms.addEventListener('click', (event) => {
    if (!event.target.closest('[data-room-photo]')) return;
    coverImage.animate(
      [{ opacity: 0.25, scale: 1.05 }, { opacity: 1, scale: 1 }],
      { duration: 700, easing: 'cubic-bezier(.2, .7, .2, 1)' },
    );
  });
}
