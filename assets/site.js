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
    gallery.classList.add('gallery-enhanced');
    const link = gallery.querySelector('[data-open-gallery]');
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      photos = [
        { src: link.href, alt: link.querySelector('img').alt },
        ...Array.from(gallery.querySelectorAll('[data-photo]'), (photo) => ({
          src: photo.href,
          alt: photo.dataset.photo,
        })),
      ];
      trigger = link;
      title.textContent = gallery.querySelector('h3').textContent;
      showPhoto(0);
      photoDialog.showModal();
    });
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
  const preferredLocation = query.get('location');

  if (purpose) document.querySelector('#quote-title').textContent = purpose;
  if (Array.from(locationField.options).some((option) => option.value === preferredLocation)) {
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
      `Preferred location: ${locationField.selectedOptions[0].text}`,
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
