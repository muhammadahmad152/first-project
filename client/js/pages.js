/* ==========================================================================
   pages.js — feedback and contact forms.
   ========================================================================== */

(function () {
  'use strict';

  const page = document.body.dataset.page;
  const user = getStoredUser();

  function showFormError(form, message) {
    let box = form.querySelector('.form-error');
    if (!box) {
      box = document.createElement('div');
      box.className = 'form-error';
      box.setAttribute('role', 'alert');
      form.prepend(box);
    }
    box.textContent = message;
  }

  function clearFormError(form) {
    const box = form.querySelector('.form-error');
    if (box) box.remove();
  }

  function prefill(form) {
    if (!user) return;
    if (form.name && !form.name.value) form.name.value = user.name || '';
    if (form.email && !form.email.value) form.email.value = user.email || '';
  }

  /* ------------------------------------------------------------------------
     Feedback
     ------------------------------------------------------------------------ */

  const feedbackForm = document.getElementById('feedback-form');

  if (page === 'feedback' && feedbackForm) {
    prefill(feedbackForm);

    const submit = feedbackForm.querySelector('button[type="submit"]');
    const success = document.getElementById('feedback-success');

    feedbackForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormError(feedbackForm);

      const name = feedbackForm.name.value.trim();
      const email = feedbackForm.email.value.trim();
      const message = feedbackForm.message.value.trim();
      const ratingInput = feedbackForm.querySelector('input[name="rating"]:checked');
      const rating = ratingInput ? Number(ratingInput.value) : 0;

      if (name.length < 2) {
        showFormError(feedbackForm, 'Please enter your name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showFormError(feedbackForm, 'Please enter a valid email address.');
        return;
      }
      if (message.length < 5) {
        showFormError(feedbackForm, 'Please tell us a little more (at least 5 characters).');
        return;
      }
      if (!rating) {
        showFormError(feedbackForm, 'Please choose a star rating.');
        return;
      }

      setButtonBusy(submit, true, 'Sending…');
      try {
        await api.post('/feedback', { name, email, message, rating });
        toast('Thank you for your feedback!');
        if (success) success.classList.remove('hidden');
        feedbackForm.reset();
        prefill(feedbackForm);
        const five = feedbackForm.querySelector('input[name="rating"][value="5"]');
        if (five) five.checked = true;
      } catch (error) {
        showFormError(feedbackForm, error.message);
      } finally {
        setButtonBusy(submit, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Contact
     ------------------------------------------------------------------------ */

  const contactForm = document.getElementById('contact-form');

  if (page === 'contact' && contactForm) {
    prefill(contactForm);

    const submit = contactForm.querySelector('button[type="submit"]');
    const success = document.getElementById('contact-success');

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormError(contactForm);

      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const subject = contactForm.subject.value.trim();
      const message = contactForm.message.value.trim();

      if (name.length < 2) {
        showFormError(contactForm, 'Please enter your name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showFormError(contactForm, 'Please enter a valid email address.');
        return;
      }
      if (message.length < 5) {
        showFormError(contactForm, 'Please include a short message (at least 5 characters).');
        return;
      }

      setButtonBusy(submit, true, 'Sending…');
      try {
        await api.post('/contact', { name, email, subject, message });
        toast('Message sent — we will get back to you soon.');
        if (success) success.classList.remove('hidden');
        contactForm.reset();
        prefill(contactForm);
      } catch (error) {
        showFormError(contactForm, error.message);
      } finally {
        setButtonBusy(submit, false);
      }
    });
  }
})();
