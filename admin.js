(() => {
  const cfg = window.CLEAN_FREAKS_CONFIG || {};
  const ready = cfg.supabaseUrl?.includes('supabase.co') && cfg.supabaseAnonKey;
  const db = ready && window.supabase
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
    : null;
  const $ = (selector) => document.querySelector(selector);
  let bookings = [];
  let selected = null;

  const loginPanel = $('#loginPanel');
  const dashboard = $('#dashboard');

  if (!db) {
    $('#loginError').textContent = 'Connect Supabase first: check supabaseUrl and supabaseAnonKey in config.js.';
    $('#loginForm').addEventListener('submit', (event) => event.preventDefault());
    return;
  }

  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    $('#loginError').textContent = '';
    $('#resetMessage').textContent = '';
    const { error } = await db.auth.signInWithPassword({
      email: $('#loginEmail').value.trim(),
      password: $('#loginPassword').value,
    });
    if (error) {
      $('#loginError').textContent = error.message;
      return;
    }
    await boot();
  });

  $('#forgotPassword').addEventListener('click', async () => {
    const email = $('#loginEmail').value.trim();
    $('#loginError').textContent = '';
    $('#resetMessage').textContent = '';
    if (!email) {
      $('#loginError').textContent = 'Enter your administrator email address above first.';
      $('#loginEmail').focus();
      return;
    }
    const button = $('#forgotPassword');
    button.disabled = true;
    button.textContent = 'Sending reset email…';
    const redirectTo = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}reset-password.html`;
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
    button.disabled = false;
    button.textContent = 'Forgot your password?';
    if (error) {
      $('#loginError').textContent = error.message;
      return;
    }
    $('#resetMessage').textContent = 'If an administrator account exists for this email, Supabase will send a password reset link. Check your inbox and spam folder.';
  });

  $('#signOut').addEventListener('click', async () => {
    await db.auth.signOut();
    dashboard.hidden = true;
    loginPanel.hidden = false;
  });

  db.auth.onAuthStateChange((_event, session) => {
    if (session) boot();
    else {
      dashboard.hidden = true;
      loginPanel.hidden = false;
    }
  });

  async function boot() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    loginPanel.hidden = true;
    dashboard.hidden = false;
    await loadBookings();
  }

  async function loadBookings() {
    $('#dashboardError').textContent = '';
    const { data, error } = await db.from('bookings').select('*').order('created_at', { ascending: false });
    if (error) {
      $('#dashboardError').textContent = error.message;
      return;
    }
    bookings = data || [];
    $('#totalCount').textContent = bookings.length;
    $('#pendingCount').textContent = bookings.filter((item) => item.status === 'pending').length;
    $('#confirmedCount').textContent = bookings.filter((item) => item.status === 'confirmed').length;
    $('#completedCount').textContent = bookings.filter((item) => item.status === 'completed').length;
    render();
  }

  function render() {
    const query = $('#searchBookings').value.toLowerCase();
    const status = $('#statusFilter').value;
    const list = bookings.filter((booking) =>
      (status === 'all' || booking.status === status) &&
      [booking.reference, booking.customer_name, booking.email, booking.service, booking.phone]
        .some((value) => (value || '').toLowerCase().includes(query))
    );
    const body = $('#bookingRows');
    body.innerHTML = '';
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="5">No matching booking requests.</td></tr>';
      return;
    }
    list.forEach((booking) => {
      const row = document.createElement('tr');
      const customer = document.createElement('td');
      const reference = document.createElement('strong');
      reference.textContent = booking.reference || 'Booking';
      const contact = document.createElement('small');
      contact.textContent = `${booking.customer_name} · ${booking.phone}`;
      customer.append(reference, contact);
      const service = document.createElement('td');
      service.textContent = booking.service;
      const date = document.createElement('td');
      date.textContent = `${booking.preferred_date} · ${booking.preferred_time}`;
      const statusCell = document.createElement('td');
      const pill = document.createElement('span');
      pill.className = `status-pill status-${booking.status}`;
      pill.textContent = (booking.status || 'pending').replace('_', ' ');
      statusCell.append(pill);
      const action = document.createElement('td');
      const button = document.createElement('button');
      button.className = 'view-button';
      button.textContent = 'View →';
      button.addEventListener('click', () => openBooking(booking.id));
      action.append(button);
      row.append(customer, service, date, statusCell, action);
      body.append(row);
    });
  }

  $('#searchBookings').addEventListener('input', render);
  $('#statusFilter').addEventListener('change', render);

  function openBooking(id) {
    selected = bookings.find((booking) => booking.id === id);
    if (!selected) return;
    $('#modalTitle').textContent = selected.reference || 'Booking details';
    $('#modalStatus').value = selected.status || 'pending';
    $('#modalNotes').value = selected.internal_notes || '';
    $('#appointmentDate').value = selected.preferred_date || '';
    $('#appointmentTime').value = selected.preferred_time || '';
    $('#modalError').textContent = '';
    const pairs = [
      ['CUSTOMER', selected.customer_name], ['EMAIL', selected.email], ['PHONE', selected.phone],
      ['WHATSAPP', selected.whatsapp || '—'], ['SERVICE', selected.service],
      ['PROPERTY', `${selected.property_type || '—'} · ${selected.property_size || 'size not specified'}`],
      ['BEDROOMS / BATHROOMS', `${selected.bedrooms || '—'} / ${selected.bathrooms || '—'}`],
      ['FREQUENCY', selected.frequency || '—'], ['PREFERRED DATE', selected.preferred_date],
      ['PREFERRED TIME', selected.preferred_time], ['ALTERNATIVE DATE', selected.alternative_date || '—'],
      ['ADDRESS', `${selected.address}, ${selected.suburb}, ${selected.city || ''}`],
      ['SPECIAL REQUIREMENTS', selected.special_requirements || '—'],
      ['SUBMITTED', new Date(selected.created_at).toLocaleString()],
    ];
    const box = $('#bookingDetails');
    box.innerHTML = '';
    pairs.forEach(([label, value]) => {
      const item = document.createElement('div');
      item.className = 'detail-item';
      const heading = document.createElement('small');
      heading.textContent = label;
      const detail = document.createElement('strong');
      detail.textContent = value || '—';
      item.append(heading, detail);
      box.append(item);
    });
    $('#bookingModal').hidden = false;
  }

  $('#closeModal').addEventListener('click', () => { $('#bookingModal').hidden = true; });
  $('#bookingModal').addEventListener('click', (event) => {
    if (event.target === $('#bookingModal')) $('#bookingModal').hidden = true;
  });

  $('#saveBooking').addEventListener('click', async () => {
    if (!selected) return;
    const button = $('#saveBooking');
    button.disabled = true;
    button.textContent = 'Saving and notifying…';
    $('#modalError').textContent = '';
    try {
      const { data: { session } } = await db.auth.getSession();
      if (!session?.access_token) throw new Error('Your administrator session has expired. Please sign in again.');

      const { data, error } = await db.functions.invoke('booking-management', {
        body: {
          bookingId: selected.id,
          status: $('#modalStatus').value,
          internalNotes: $('#modalNotes').value,
          preferredDate: $('#appointmentDate').value,
          preferredTime: $('#appointmentTime').value.trim(),
        },
      });
      if (error) {
        let message = error.message || 'Could not update this booking.';
        try {
          const context = error.context;
          if (context?.json) {
            const body = await context.json();
            if (body?.error) message = body.error;
          }
        } catch (_) { /* Keep the original function error. */ }
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || 'The booking update could not be completed.');

      $('#bookingModal').hidden = true;
      await loadBookings();
      if (data.emailSent) {
        $('#dashboardError').textContent = data.emailMessage || 'Booking saved and customer email sent.';
        $('#dashboardError').classList.remove('admin-error');
        $('#dashboardError').classList.add('admin-success');
      } else if (data.emailError) {
        $('#dashboardError').classList.remove('admin-success');
        $('#dashboardError').classList.add('admin-error');
        $('#dashboardError').textContent = `Booking was saved, but the customer email could not be sent: ${data.emailError}`;
      }
    } catch (error) {
      $('#modalError').textContent = error.message || 'Something went wrong while saving this booking.';
    } finally {
      button.disabled = false;
      button.textContent = 'Save changes ↗';
    }
  });

  boot();
})();
