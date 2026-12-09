(async function () {
  const COLORES = { chaleco: '#d4ff3a', contorno: '#ff2a2a', farol: '#ffb547' };

  const mapa = L.map('mapa', {
    zoomControl: false, scrollWheelZoom: false, dragging: !L.Browser.mobile, attributionControl: true
  });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 20, subdomains: 'abcd',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(mapa);

  const datos = await fetch('data/puntos.geojson').then(r => r.json());
  const capas = {};

  datos.features.forEach(f => {
    const p = f.properties;
    if (p.tipo === 'avenida') {
      capas[p.id] = L.geoJSON(f, { style: { color: COLORES.chaleco, weight: 5, opacity: .55 } }).addTo(mapa);
    } else if (p.tipo === 'tramo') {
      capas[p.id] = L.geoJSON(f, { style: { color: COLORES.contorno, weight: 9, opacity: 0, lineCap: 'round' } }).addTo(mapa);
    } else {
      const [lng, lat] = f.geometry.coordinates;
      const icono = L.divIcon({ className: '', html: `<div class="marcador" data-id="${p.id}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
      capas[p.id] = L.marker([lat, lng], { icon: icono })
        .bindTooltip(`${p.nombre}<br><small>${p.lugar}</small>`, { className: 'rotulo', direction: 'top', offset: [0, -12] })
        .addTo(mapa);
    }
  });

  mapa.fitBounds(capas.avenida.getBounds(), { padding: [40, 40] });

  // Pictogramas del conteo
  document.querySelectorAll('.pictograma').forEach(el => {
    const adultos = +el.dataset.adultos, ninos = +el.dataset.ninos;
    el.innerHTML = '<i></i>'.repeat(adultos) + '<i class="nino"></i>'.repeat(ninos);
  });

  function enfocar(id) {
    document.querySelectorAll('.marcador').forEach(m => m.classList.toggle('activo', m.dataset.id === id));
    Object.values(capas).forEach(c => c.closeTooltip && c.closeTooltip());
    capas['tramo-conteo'].setStyle({ opacity: id === 'tramo-conteo' ? .9 : 0 });

    const capa = capas[id];
    if (!capa) return;
    if (capa.getLatLng) {
      mapa.flyTo(capa.getLatLng(), 18, { duration: 1.2 });
      setTimeout(() => capa.openTooltip(), 1250);
    } else {
      mapa.flyToBounds(capa.getBounds(), { padding: [60, 60], duration: 1.2 });
    }
  }

  const scroller = scrollama();
  scroller.setup({ step: '.paso', offset: 0.6 }).onStepEnter(({ element }) => {
    document.querySelectorAll('.paso').forEach(p => p.classList.remove('activo'));
    element.classList.add('activo');
    enfocar(element.dataset.foco);
  });
  window.addEventListener('resize', scroller.resize);

  // Modo editor: agrega ?editar a la URL y haz clic para obtener coordenadas [lng, lat]
  if (new URLSearchParams(location.search).has('editar')) {
    mapa.scrollWheelZoom.enable(); mapa.dragging.enable();
    const caja = Object.assign(document.createElement('div'), { className: 'editor', textContent: 'Haz clic en el mapa…' });
    document.body.appendChild(caja);
    mapa.on('click', e => {
      const txt = `[${e.latlng.lng.toFixed(5)}, ${e.latlng.lat.toFixed(5)}]`;
      caja.textContent = txt + '  (copiado)';
      navigator.clipboard && navigator.clipboard.writeText(txt);
    });
  }
})();
