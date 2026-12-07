"use strict";
initTheme();
if (document.querySelector('#map')) setupMap();
if (document.querySelector('#bc-map')) initCommunityMap();
initNavigation();
initMotion();
initInstagram();
initResources();

function initTheme() {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;
  const root = document.documentElement;
  const sync = theme => {
    root.setAttribute('data-theme', theme);
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
  };
  sync(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    sync(next);
    try { localStorage.setItem('theme', next); } catch {}
  });
}

function initNavigation() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (!toggle || !nav) return;
  toggle.hidden = false;
  function closeMenu() {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  window.matchMedia('(min-width: 1100px)').addEventListener('change', closeMenu);
}

function initMotion() {
  const header = document.querySelector('header');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, {passive: true});
  onScroll();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      obs.unobserve(entry.target);
    }
  }, {threshold: 0.1, rootMargin: '0px 0px -40px 0px'});
  document.querySelectorAll('.cards').forEach(grid => {
    [...grid.children].forEach((card, i) => card.style.setProperty('--d', `${Math.min(i, 3) * 80}ms`));
  });
  document.querySelectorAll('main .card, .pathways > a').forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
  });
}

function initInstagram() {
  const grid = document.querySelector('#instagram-posts');
  if (!grid) return;
  const fallback = document.querySelector('#instagram-fallback');
  const section = document.querySelector('#our-work') || grid;
  const postUrl = value => {
    try {
      const url = new URL(value);
      const valid = url.protocol === 'https:' && url.hostname === 'www.instagram.com' && /^\/(p|reel)\/[\w-]+\/?$/.test(url.pathname);
      return valid ? url.href : null;
    } catch { return null; }
  };
  function createCard(url, index = 0, total = 1, compact = false) {
    const quote = document.createElement('blockquote');
    quote.className = 'instagram-media';
    quote.dataset.instgrmPermalink = url;
    quote.dataset.instgrmVersion = '14';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'Instagram';
    const title = document.createElement('h3');
    title.textContent = 'Community update';
    const note = document.createElement('p');
    note.textContent = 'View this post on Instagram.';
    const link = document.createElement('a');
    link.href = url;
    link.textContent = 'View on Instagram ↗';
    const place = document.querySelector(`.reached-list [data-post="${url}"]`)?.dataset.community;
    link.setAttribute('aria-label', place ? `View on Instagram: ${place} post` : `View on Instagram: community update ${index + 1} of ${total}`);
    if (!compact) quote.append(eyebrow, title, note);
    quote.append(link);
    return quote;
  }
  function verifyEmbeds(panels) {
    setTimeout(() => {
      panels.forEach(({panel, url}, i) => {
        const frame = panel.querySelector('iframe.instagram-media');
        if (frame && frame.offsetHeight < 50) panel.replaceChildren(createCard(url, i, panels.length, panel.classList.contains('deck-card')));
      });
    }, 4000);
  }
  let embedRequested = false;
  function loadEmbeds(panels) {
    if (embedRequested) return;
    embedRequested = true;
    const processEmbeds = () => {
      try { window.instgrm?.Embeds.process(); } catch {}
      verifyEmbeds(panels);
    };
    if (window.instgrm) { processEmbeds(); return; }
    const script = document.createElement('script');
    script.src = 'https://www.instagram.com/embed.js';
    script.async = true;
    script.onload = processEmbeds;
    script.onerror = () => {};
    document.body.append(script);
  }
  function normalize(data) {
    return data.map(item => typeof item === 'string'
      ? {event: '', posts: [item]}
      : {event: String(item.event || ''), posts: Array.isArray(item.posts) ? item.posts : []})
      .map(group => ({event: group.event, posts: group.posts.map(postUrl).filter(Boolean)}))
      .filter(group => group.posts.length);
  }
  function buildDeck(group, startIndex, total, panels) {
    const count = group.posts.length;
    const deck = document.createElement('div');
    deck.className = 'deck';
    deck.dataset.count = String(count);
    deck.setAttribute('role', 'group');
    deck.setAttribute('aria-roledescription', 'stack of posts');
    deck.setAttribute('aria-label', `${group.event || 'Community updates'}, ${count} posts`);
    const title = document.createElement('h3');
    title.className = 'deck-title';
    title.textContent = group.event || 'Community updates';
    const stack = document.createElement('div');
    stack.className = 'deck-stack';
    const cards = group.posts.map((url, i) => {
      const card = document.createElement('article');
      card.className = 'social-panel deck-card';
      card.append(createCard(url, startIndex + i, total, true));
      stack.append(card);
      panels.push({panel: card, url});
      return card;
    });
    const controls = document.createElement('div');
    controls.className = 'deck-controls';
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'deck-prev';
    prev.textContent = '‹';
    prev.setAttribute('aria-label', 'Previous post');
    const status = document.createElement('span');
    status.className = 'deck-status';
    status.setAttribute('aria-live', 'polite');
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'deck-next';
    next.textContent = '›';
    next.setAttribute('aria-label', 'Next post');
    controls.append(prev, status, next);
    let current = 0;
    const show = index => {
      current = (index + count) % count;
      cards.forEach((card, i) => {
        const active = i === current;
        card.classList.toggle('is-active', active);
        card.toggleAttribute('inert', !active);
        card.setAttribute('aria-hidden', String(!active));
      });
      status.textContent = `${current + 1} / ${count}`;
    };
    prev.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    show(0);
    deck.append(title, stack, controls);
    return deck;
  }
  function renderPosts(data) {
    const groups = normalize(data);
    if (!groups.length) return;
    const total = groups.reduce((sum, group) => sum + group.posts.length, 0);
    const panels = [];
    let index = 0;
    groups.forEach(group => {
      if (group.posts.length === 1) {
        const panel = document.createElement('article');
        panel.className = 'social-panel';
        panel.append(createCard(group.posts[0], index, total));
        grid.append(panel);
        panels.push({panel, url: group.posts[0]});
      } else {
        grid.append(buildDeck(group, index, total, panels));
      }
      index += group.posts.length;
    });
    if (fallback) fallback.hidden = true;
    if (!('IntersectionObserver' in window)) { loadEmbeds(panels); return; }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadEmbeds(panels);
    }, {rootMargin: '600px 0px'});
    observer.observe(section);
  }
  fetch('data/instagram.json')
    .then(response => {
      if (!response.ok) throw new Error('instagram');
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('instagram');
      renderPosts(data);
    })
    .catch(() => {});
}

function initResources() {
  const filters = document.querySelector('.resource-filters');
  if (!filters) return;
  const buttons = [...filters.querySelectorAll('button')];
  const cards = [...document.querySelectorAll('.resources-page .resource-card')];
  const count = document.querySelector('.resource-count');
  filters.hidden = false;
  function show(category) {
    let total = 0;
    cards.forEach(card => {
      card.hidden = category !== 'All' && card.dataset.category !== category;
      if (!card.hidden) total++;
    });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    count.textContent = `${total} ${total === 1 ? 'resource' : 'resources'}`;
  }
  buttons.forEach(button => button.addEventListener('click', () => show(button.dataset.filter)));
  show('All');
}

async function setupMap() {
  const status = document.querySelector('#map-status');
  const listings = document.querySelector('#listings');
  const search = document.querySelector('#search');
  const region = document.querySelector('#region');
  const reset = document.querySelector('#reset-filters');
  let map, markers, route, providers = [], request = 0;
  if (window.L) {
    map = L.map('map', {scrollWheelZoom: false}).setView([53.5, -124], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    markers = L.layerGroup().addTo(map);
  }
  const coordinates = item => typeof item.lat === 'number' && typeof item.lon === 'number' && Number.isFinite(item.lat) && Number.isFinite(item.lon) && Math.abs(item.lat) <= 90 && Math.abs(item.lon) <= 180;
  function text(parent, tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  function link(parent, label, value) {
    try {
      const url = new URL(value);
      if (!['https:', 'http:', 'tel:'].includes(url.protocol)) return;
      const node = text(parent, 'a', label);
      node.href = url.href;
      return node;
    } catch { return; }
  }
  function button(parent, label, action) {
    const node = text(parent, 'button', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  async function directions(item) {
    const current = ++request;
    if (route) { map.removeLayer(route); route = null; }
    if (!navigator.geolocation) { status.textContent = 'Your browser cannot share your location.'; return; }
    status.textContent = 'Allow location access to get driving directions.';
    navigator.geolocation.getCurrentPosition(async position => {
      if (current !== request) return;
      status.textContent = 'Finding a driving route.';
      const {latitude, longitude} = position.coords;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${longitude},${latitude};${item.lon},${item.lat}?overview=full&geometries=geojson`;
        const response = await fetch(url, {signal: controller.signal});
        if (!response.ok) throw new Error('route');
        const data = await response.json();
        if (data.code !== 'Ok' || !data.routes?.length) throw new Error('route');
        if (current !== request) return;
        route = L.geoJSON(data.routes[0].geometry, {style: {color: '#0b2d4e', weight: 5}}).addTo(map);
        map.fitBounds(route.getBounds(), {padding: [25, 25]});
        status.textContent = `Driving route to ${item.organization}.`;
      } catch {
        if (current === request) status.textContent = 'The driving route is unavailable. Try again later.';
      } finally { clearTimeout(timer); }
    }, error => {
      if (current === request) status.textContent = error.code === 1 ? 'Location access was denied. Allow location access to get directions.' : 'Your location is unavailable. Try again later.';
    }, {timeout: 15000, maximumAge: 60000});
  }
  function render() {
    request++;
    if (route) { map.removeLayer(route); route = null; }
    listings.replaceChildren();
    markers?.clearLayers();
    const query = search.value.trim().toLowerCase();
    const shown = providers.filter(item => (!region.value || item.region === region.value) && [item.organization, item.city, item.address, item.profession].join(' ').toLowerCase().includes(query));
    reset.hidden = !query && !region.value;
    status.textContent = `${shown.length} ${shown.length === 1 ? 'location' : 'locations'}`;
    if (!map) status.textContent += ' · Map unavailable; location details are below.';
    if (!shown.length) {
      const empty = text(listings, 'li', '');
      text(empty, 'h3', 'No matching locations');
      text(empty, 'p', 'Try a different city or reset the filters. You can also use the provider directories below.');
    }
    shown.forEach(item => {
      const li = document.createElement('li');
      const selectButton = text(li, 'button', item.city, 'listing-select');
      selectButton.type = 'button';
      selectButton.setAttribute('aria-pressed', 'false');
      text(li, 'h3', item.organization.replace(', ' + item.city, ''));
      text(li, 'p', item.profession, 'listing-type');
      text(li, 'p', item.address, 'listing-address');
      const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(item.address + ', ' + item.city + ', BC')}`;
      const links = document.createElement('div');
      links.className = 'listing-links';
      link(links, 'Call ↗', `tel:${String(item.phone).replace(/[^+\d]/g, '')}`);
      link(links, 'Website ↗', item.website);
      link(links, 'Directions ↗', gmapsUrl);
      li.append(links);
      const details = document.createElement('details');
      text(details, 'summary', 'Before you visit');
      text(details, 'p', 'Confirm appointments, coverage, referral requirements, accessibility and language support with the provider.');
      link(details, 'Location source ↗', item.source_url);
      text(details, 'p', `Location checked ${item.last_confirmed}.`, 'listing-reviewed');
      li.append(details);
      let marker;
      const select = (fromMap = false) => {
        listings.querySelectorAll('li').forEach(node => {
          node.classList.remove('selected');
          node.querySelector('.listing-select')?.setAttribute('aria-pressed', 'false');
        });
        li.classList.add('selected');
        selectButton.setAttribute('aria-pressed', 'true');
        if (marker) {
          if (!fromMap) map.setView([item.lat, item.lon], 13);
          marker.openPopup();
        }
        if (fromMap) li.scrollIntoView({block: 'nearest'});
      };
      selectButton.addEventListener('click', () => select());
      if (map && coordinates(item)) button(links, 'View map', () => { select(); document.querySelector('#map').scrollIntoView({block: 'center'}); });
      if (map && coordinates(item)) {
        marker = L.marker([item.lat, item.lon], {
          alt: item.organization, title: item.city
        }).addTo(markers);
        const popup = document.createElement('div');
        text(popup, 'strong', item.organization);
        text(popup, 'p', item.address);
        const popupLinks = document.createElement('p');
        link(popupLinks, item.phone, `tel:${String(item.phone).replace(/[^+\d]/g, '')}`);
        popupLinks.append(' · ');
        link(popupLinks, 'Website ↗', item.website);
        popupLinks.append(' · ');
        link(popupLinks, 'Directions ↗', gmapsUrl);
        popup.append(popupLinks);
        button(popup, 'Drive here', () => { select(true); directions(item); });
        marker.bindPopup(popup);
        marker.on('click', () => select(true));
      }
      listings.append(li);
    });
    const points = shown.filter(coordinates).map(item => [item.lat, item.lon]);
    if (map && points.length) map.fitBounds(points, {padding: [45, 45], maxZoom: 12});
    else if (map) map.setView([53.5, -124], 5);
    if (map) requestAnimationFrame(() => map.invalidateSize());
  }
  if (map) window.addEventListener('resize', () => map.invalidateSize());
  try {
    const response = await fetch('data/providers.json');
    if (!response.ok) throw new Error('data');
    providers = await response.json();
    if (!Array.isArray(providers)) throw new Error('data');
    [...new Set(providers.map(item => item.region).filter(Boolean))].sort().forEach(value => region.add(new Option(value, value)));
    region.addEventListener('change', render);
    search.addEventListener('input', render);
    reset.addEventListener('click', () => { search.value = ''; region.value = ''; render(); search.focus(); });
    render();
  } catch {
    status.textContent = 'Locations could not load.';
    const errLi = text(listings, 'li', '');
    text(errLi, 'p', 'Use the provider directories below to continue your search.');
  }
}

function clusterPins(pins, distance = 13) {
  const groups = pins.map(pin => ({x: Number(pin.dataset.x), y: Number(pin.dataset.y), pins: [pin]}));
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      if (!groups[i].pins.some(a => groups[j].pins.some(b =>
        Math.hypot(Number(a.dataset.x) - Number(b.dataset.x), Number(a.dataset.y) - Number(b.dataset.y)) <= distance))) continue;
      groups[i].pins.push(...groups[j].pins);
      groups.splice(j, 1);
      i = -1;
      break;
    }
  }
  for (const group of groups) {
    group.x = group.pins.reduce((sum, pin) => sum + Number(pin.dataset.x), 0) / group.pins.length;
    group.y = group.pins.reduce((sum, pin) => sum + Number(pin.dataset.y), 0) / group.pins.length;
  }
  return groups;
}

function clusterCountText(group) { return String(group.pins.length); }

function createMapViewController(bcView, lowerView, back, reducedMotion) {
  return next => {
    bcView.hidden = next !== 'bc';
    lowerView.hidden = next !== 'lower';
    back.hidden = next !== 'lower';
    if (reducedMotion) return;
    const target = next === 'lower' ? lowerView : bcView;
    target.classList.remove('map-view-enter');
    void target.offsetWidth;
    target.classList.add('map-view-enter');
  };
}

function clusterZoomBounds(pins, current, original) {
  const xs = pins.map(pin => Number(pin.dataset.x));
  const ys = pins.map(pin => Number(pin.dataset.y));
  const xSpan = Math.max(...xs) - Math.min(...xs);
  const ySpan = Math.max(...ys) - Math.min(...ys);
  if (xSpan === 0 && ySpan === 0) return null;

  const aspect = original.width / original.height;
  const width = Math.max(26, Math.max(xSpan, ySpan * aspect) * 2.8);
  if (width >= current.width * .92) return null;

  const height = width / aspect;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const x = clamp((Math.min(...xs) + Math.max(...xs) - width) / 2, original.x, original.x + original.width - width);
  const y = clamp((Math.min(...ys) + Math.max(...ys) - height) / 2, original.y, original.y + original.height - height);
  return {x, y, width, height};
}

function initCommunityMap() {
  const map = document.querySelector('#bc-map');
  if (!map) return;

  const items = new Map([...document.querySelectorAll('.reached-list [data-event]')]
    .map(row => [row.dataset.event, row]));
  const bcView = document.querySelector('#bc-view');
  const lowerView = document.querySelector('#lower-mainland-view');
  const back = document.querySelector('#back-to-bc');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const changeView = createMapViewController(bcView, lowerView, back, reduceMotion);
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  bcView.parentElement.append(status);
  const provincePins = [...map.querySelectorAll('.pin')];
  const isRegional = pin => pin.dataset.regional === '1';
  let active = [];
  let returnEvents = [];
  let regionalView, regionalBounds;
  const zoomHistory = [];
  let pending = false;
  let failed = false;

  function highlight(events) {
    const chosen = new Set(events);
    items.forEach((row, event) => row.classList.toggle('is-active', chosen.has(event)));
    for (const view of [map, regionalView]) {
      view?.querySelectorAll('[data-event]').forEach(pin => pin.classList.toggle('is-active', chosen.has(pin.dataset.event)));
      view?.querySelectorAll('.cluster-pin').forEach(pin => {
        pin.classList.toggle('is-active', pin.members.some(member => chosen.has(member.dataset.event)));
      });
    }
  }

  function showEvents(pins) {
    active = pins.map(pin => pin.dataset.event);
    highlight(active);
    items.get(active[0])?.querySelector('.post-link')?.focus();
    highlight(active);
  }

  function setRegionalBounds(bounds) {
    regionalView.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
    lowerView.classList.toggle('is-zoomed', bounds.width < regionalBounds.width);
    back.textContent = zoomHistory.length ? 'Zoom out' : 'Back to BC';
    renderClusters(regionalView, [...regionalView.querySelectorAll('.place-pin')], true);
  }

  function zoomToCluster(pins) {
    const {x, y, width, height} = regionalView.viewBox.baseVal;
    const current = {x, y, width, height};
    const next = clusterZoomBounds(pins, current, regionalBounds);
    if (!next) {
      showEvents(pins);
      return;
    }
    zoomHistory.push(current);
    setRegionalBounds(next);
    highlight(active);
    back.focus({preventScroll: true});
  }

  function bindMarker(marker, activate, ids) {
    marker.setAttribute('role', 'button');
    marker.setAttribute('tabindex', '0');
    marker.addEventListener('click', activate);
    marker.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
    for (const type of ['mouseenter', 'focusin']) marker.addEventListener(type, () => highlight(ids));
    for (const type of ['mouseleave', 'focusout']) marker.addEventListener(type, () => highlight(active));
  }

  function setView(view, from = []) {
    if (view === 'lower') {
      if (from.length) returnEvents = from.map(pin => pin.dataset.event);
      if (!regionalView) {
        pending = !failed;
        status.textContent = failed ? 'Regional map could not load.' : 'Loading regional map…';
        return;
      }
      pending = false;
      changeView('lower');
      zoomHistory.length = 0;
      setRegionalBounds(regionalBounds);
      back.focus();
    } else {
      pending = false;
      const returning = bcView.hidden;
      changeView('bc');
      if (returning) {
        const marker = [...map.querySelectorAll('.cluster-pin')].find(pin =>
          pin.members.some(member => returnEvents.includes(member.dataset.event)));
        const single = provincePins.find(pin => returnEvents.includes(pin.dataset.event) && pin.getAttribute('display') !== 'none');
        (marker || single)?.focus();
      }
    }
    status.textContent = '';
  }

  function renderClusters(view, pins, regional) {
    if (!view.getBoundingClientRect().width) return;
    const focusedMarker = document.activeElement?.members;
    view.querySelectorAll('.cluster-pin').forEach(marker => marker.remove());
    const bounds = view.viewBox.baseVal;
    const viewScale = view.getBoundingClientRect().width / bounds.width;
    const visible = pins.filter(pin => {
      const x = Number(pin.dataset.x), y = Number(pin.dataset.y);
      const inView = x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height;
      pin.setAttribute('tabindex', inView ? '0' : '-1');
      if (inView) pin.removeAttribute('display');
      else pin.setAttribute('display', 'none');
      if (regional) {
        const pinScale = Math.min(1, 1.05 / viewScale);
        pin.setAttribute('transform', `translate(${x} ${y}) scale(${pinScale})`);
      }
      return inView;
    });
    for (const group of clusterPins(visible, 22 / viewScale)) {
      if (group.pins.length === 1) continue;
      const ids = group.pins.map(pin => pin.dataset.event);
      group.pins.forEach(pin => {
        pin.setAttribute('display', 'none');
        pin.setAttribute('tabindex', '-1');
      });
      const marker = document.createElementNS(svgNamespace, 'g');
      marker.classList.add('cluster-pin');
      marker.members = group.pins;
      const markerScale = 1.05 / viewScale;
      marker.setAttribute('transform', `translate(${group.x} ${group.y}) scale(${markerScale})`);
      const opensRegional = !regional && group.pins.every(isRegional);
      const canZoom = regional && clusterZoomBounds(group.pins, bounds, regionalBounds);
      const actionLabel = opensRegional && !failed ? 'Open regional map.' : canZoom ? 'Zoom in.' : 'Show event entries.';
      marker.setAttribute('aria-label', `${ids.length} nearby events. ${actionLabel}`);
      const shape = document.createElementNS(svgNamespace, 'path');
      shape.setAttribute('d', 'M0 0C-4-6-11-13-11-20A11 11 0 1 1 11-20C11-13 4-6 0 0Z');
      const count = document.createElementNS(svgNamespace, 'text');
      count.setAttribute('y', '-17');
      count.textContent = clusterCountText(group);
      marker.append(shape, count);
      bindMarker(marker, () => {
        if (canZoom) zoomToCluster(group.pins);
        else if (opensRegional && !failed) setView('lower', group.pins);
        else showEvents(group.pins);
      }, ids);
      view.append(marker);
    }
    if (focusedMarker) {
      const replacement = [...view.querySelectorAll('.cluster-pin')].find(marker =>
        marker.members.some(pin => focusedMarker.includes(pin)));
      const single = focusedMarker.find(pin => view.contains(pin) && pin.getAttribute('display') !== 'none');
      (replacement || single)?.focus();
    }
    highlight(active);
  }

  const preparePin = pin => {
    const title = pin.querySelector('title').textContent;
    pin.setAttribute('aria-label', title);
    bindMarker(pin, () => showEvents([pin]), [pin.dataset.event]);
  };
  provincePins.forEach(preparePin);
  renderClusters(map, provincePins, false);
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!bcView.hidden) renderClusters(map, provincePins, false);
      if (regionalView && !lowerView.hidden) renderClusters(regionalView, [...regionalView.querySelectorAll('.place-pin')], true);
    }).observe(bcView.parentElement);
  }
  for (const [id, row] of items) {
    const pin = provincePins.find(marker => marker.dataset.event === id);
    row.addEventListener('mouseenter', () => highlight([id]));
    row.addEventListener('mouseleave', () => highlight(active));
    row.addEventListener('focusin', () => highlight([id]));
    row.addEventListener('focusout', () => highlight(active));
    row.addEventListener('click', event => {
      if (event.target.closest('a') || !pin) return;
      active = [id];
      highlight(active);
      if (isRegional(pin) && !failed) setView('lower', [pin]);
      else if (lowerView.hidden === false) setView('bc');
    });
  }
  back.addEventListener('click', () => {
    if (zoomHistory.length) setRegionalBounds(zoomHistory.pop());
    else setView('bc');
  });
  fetch('assets/lower-mainland-map.svg?v=20261207a').then(response => {
    if (!response.ok) throw new Error('Regional map');
    return response.text();
  }).then(svg => {
    const holder = document.createElement('div');
    holder.innerHTML = svg;
    regionalView = holder.querySelector('svg');
    if (!regionalView) throw new Error('Regional map');
    const {x, y, width, height} = regionalView.viewBox.baseVal;
    regionalBounds = {x, y, width, height};
    lowerView.replaceChildren(regionalView);
    regionalView.querySelectorAll('.place-pin').forEach(preparePin);
    if (pending) setView('lower');
    highlight(active);
  }).catch(() => {
    regionalView = null;
    failed = true;
    if (pending) status.textContent = 'Regional map could not load.';
    pending = false;
  });
}
