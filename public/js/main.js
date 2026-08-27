// Trae el contenido de /api/content y arma toda la página con eso.

function apiUrl(path) {
  return (window.API_BASE || '') + path;
}

function resolveImageUrl(url) {
  if (!url) return url;
  if (url.startsWith('/uploads/')) return apiUrl(url);
  return url;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || '';
}

function renderColaboraciones(items) {
  const list = document.getElementById('colaboraciones-list');
  if (!list) return;
  list.innerHTML = '';

  items.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'servicio-card colab-card';

    const nombre = document.createElement('p');
    nombre.className = 'colab-nombre';
    nombre.textContent = item.nombre;
    card.appendChild(nombre);

    if (item.descripcion) {
      const desc = document.createElement('p');
      desc.textContent = item.descripcion;
      card.appendChild(desc);
    }

    if (item.contacto) {
      const contacto = document.createElement('span');
      contacto.className = 'colab-contacto';
      contacto.textContent = item.contacto;
      card.appendChild(contacto);
    }

    if (item.url) {
      const a = document.createElement('a');
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'colab-link';
      a.textContent = 'Ver más ↗';
      card.appendChild(a);
    }

    list.appendChild(card);
  });
}

function renderNavLabels(content) {
  document.querySelectorAll('[data-nav-label]').forEach((el) => {
    const key = el.getAttribute('data-nav-label');
    if (content[key]) el.textContent = content[key];
  });
}

// ---------- Nav móvil ----------

function initNav() {
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ---------- Formulario de contacto ----------

function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = 'Enviando...';
    status.className = 'form-status';

    const payload = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      message: form.message.value.trim(),
      website: form.website.value
    };

    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar el mensaje.');

      status.textContent = '¡Gracias! Tu mensaje fue enviado.';
      status.className = 'form-status ok';
      form.reset();
    } catch (err) {
      status.textContent = err.message || 'Ocurrió un error al enviar el mensaje.';
      status.className = 'form-status error';
    }
  });
}

// ---------- Carga inicial ----------

async function loadSite() {
  const res = await fetch(apiUrl('/api/content'));
  const { content, colaboraciones } = await res.json();

  document.title = content.site_name || 'Tentarte';
  setText('footer-brand', content.site_name);
  setText('footer-text', content.footer_text);
  document.getElementById('footer-year').textContent = String(new Date().getFullYear());

  const banner = document.getElementById('banner-image');
  if (banner) {
    if (content.banner_image) {
      banner.src = resolveImageUrl(content.banner_image);
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }
  setText('banner-title', content.banner_title);
  setText('banner-subtitle', content.banner_subtitle);

  setText('nosotros-heading', content.nosotros_heading);
  setText('nosotros-text', content.nosotros_text);

  setText('colaboraciones-heading', content.colaboraciones_heading);
  setText('colaboraciones-intro', content.colaboraciones_intro);

  setText('contact-heading', content.contact_heading);
  setText('contact-subheading', content.contact_subheading);

  renderNavLabels(content);
  renderColaboraciones(colaboraciones);
}

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initContactForm();
  loadSite().catch((err) => {
    console.error('No se pudo cargar el contenido del sitio:', err);
  });
});
