function contactFormMarkup() {
  return `<div class="contact-intro"><span class="contact-eyebrow">VİTRİN DESTEK</span>
    <h4>Bir mesaj uzağındayız.</h4><p>Siparişin, ürünlerimiz veya aklına takılanlar için bize yaz.</p></div>
    <form id="modal-contact-form" class="contact-form" onsubmit="submitContactForm(event)">
      <div class="contact-fields">
        <div class="float-field"><input id="contact-name" name="name" type="text" autocomplete="name" minlength="2" maxlength="100" required placeholder=" "><label for="contact-name">Ad soyad *</label></div>
        <div class="float-field"><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder=" "><label for="contact-email">E-posta adresi *</label></div>
      </div>
      <div class="contact-subject"><label for="contact-subject">Konu *</label>
        <select id="contact-subject" name="subject" required><option value="">Bir konu seç</option><option>Siparişim</option><option>Ürün bilgisi</option><option>İade ve değişim</option><option>Diğer</option></select></div>
      <div class="float-field"><textarea id="contact-message" name="message" rows="5" minlength="10" maxlength="3000" required placeholder=" " aria-describedby="contact-hint"></textarea><label for="contact-message">Mesajın *</label></div>
      <p id="contact-hint" class="contact-hint">10-3000 karakter. Kart bilgisi veya şifre paylaşma.</p>
      <div class="contact-trap" aria-hidden="true"><label for="contact-website">Web sitesi</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div>
      <button type="submit" class="contact-submit">Mesajı Gönder <span aria-hidden="true">↗</span></button>
      <p id="contact-status" class="contact-status" role="status" aria-live="polite" tabindex="-1"></p>
    </form>`;
}

async function submitContactForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.dataset.sending || !form.reportValidity()) return;
  const status = form.querySelector('#contact-status');
  const button = form.querySelector('button[type="submit"]');
  const body = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(body)) body[key] = body[key].trim();
  if (body.name.length < 2 || body.message.length < 10) {
    status.textContent = 'Ad soyad en az 2, mesajın en az 10 karakter olmalı.';
    status.dataset.state = 'error';
    status.focus();
    return;
  }
  form.dataset.sending = 'true';
  button.disabled = true;
  button.textContent = 'Gönderiliyor…';
  status.textContent = '';
  try {
    const response = await fetch('/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'Mesaj gönderilemedi. Lütfen tekrar dene.');
    form.reset();
    status.dataset.state = 'success';
    status.textContent = data.message;
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error instanceof TypeError || error instanceof SyntaxError
      ? 'Sunucuya ulaşılamadı. Mesajın korunuyor; lütfen tekrar dene.' : error.message;
  } finally {
    delete form.dataset.sending;
    button.disabled = false;
    button.innerHTML = 'Mesajı Gönder <span aria-hidden="true">↗</span>';
    status.focus();
  }
}
