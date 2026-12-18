(() => {
  const cfg = window.CLEAN_FREAKS_CONFIG || {};
  const configured = cfg.supabaseUrl?.includes('supabase.co') && !cfg.supabaseUrl.includes('YOUR-') && cfg.supabaseAnonKey && !cfg.supabaseAnonKey.includes('YOUR_');
  const db = configured && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  const $ = (s, root=document) => root.querySelector(s);
  $('#year').textContent = new Date().getFullYear();
  // Keep the confirmation overlay outside layout/transform containers so fixed positioning
  // is always relative to the actual viewport on desktop and mobile.
  const successOverlay = $('#successState');
  if (successOverlay && successOverlay.parentElement !== document.body) document.body.appendChild(successOverlay);
  if (cfg.contactEmail && $('#contactEmail')) { $('#contactEmail').href = `mailto:${cfg.contactEmail}`; }
  if (cfg.whatsappNumber && $('#floatingWhatsapp')) $('#floatingWhatsapp').href = `https://wa.me/${cfg.whatsappNumber}`;
  const menu = $('.menu-toggle'), nav = $('.main-nav');
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
  document.querySelectorAll('[data-service]').forEach(a => a.addEventListener('click', () => { $('#serviceSelect').value = a.dataset.service; }));
  let step = 1;
  const steps = [...document.querySelectorAll('.form-step')], bars = [...document.querySelectorAll('.form-progress span')];
  function showStep(n) { step=n; steps.forEach(el => el.classList.toggle('active', Number(el.dataset.step)===n)); bars.forEach((b,i)=>b.classList.toggle('progress-active',i<n)); $('#formError').textContent=''; }
  function validCurrentStep() { const fields=[...steps[step-1].querySelectorAll('input,select,textarea')].filter(x=>x.required); for (const f of fields) { if (!f.checkValidity()) { f.reportValidity(); return false; } } return true; }
  document.querySelectorAll('.next-step').forEach(b=>b.addEventListener('click',()=>{if(validCurrentStep())showStep(Math.min(3,step+1));}));
  document.querySelectorAll('.prev-step').forEach(b=>b.addEventListener('click',()=>showStep(Math.max(1,step-1))));
  const today = new Date(); const localToday = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10); $('#preferredDate').min=localToday; $('#alternativeDate').min=localToday;
  $('#preferredDate').addEventListener('change',()=>$('#alternativeDate').min=$('#preferredDate').value || localToday);
  function val(data,key){return (data.get(key)||'').toString().trim();}
  function makeWhatsAppMessage(d, ref) { return `Hello ${cfg.businessName || 'Clean Freaks'}! I'd like to follow up on my cleaning booking request.\n\nReference: ${ref}\nName: ${val(d,'customer_name')}\nService: ${val(d,'service')}\nCleaning team: ${val(d,'cleaners_count')==='2'?'Double Clean (2 cleaners)':'Standard Clean (1 cleaner)'}\nProperty: ${val(d,'property_type')}\nPreferred date: ${val(d,'preferred_date')}\nPreferred time: ${val(d,'preferred_time')}\nArea: ${val(d,'suburb')}, ${val(d,'city')}\n\nPlease let me know about availability and pricing. Thank you!`; }
  let publicPricing={bedroom_1:250,bedroom_2:300,bedroom_3:400,spring_surcharge:200}, publicSpecial=null;
  const bedroomSelect=$('#bedroomsSelect'), priceValue=$('#publicPriceValue');
  function updatePricePreview(){ if(!bedroomSelect||!priceValue)return; const bed=bedroomSelect.value, service=$('#serviceSelect').value; if(!service.toLowerCase().includes('standard')&&!service.toLowerCase().includes('spring')){priceValue.textContent='Our team will review your requirements and provide suitable pricing.';return;} if(!bed){priceValue.textContent='Select your bedroom count to view pricing.';return;} const n=parseInt(bed,10); if((Number.isFinite(n)&&n>=4)||bed.includes('+')){priceValue.textContent='Request a quote — our team will assess your property and provide a tailored price.';return;} if(![1,2,3].includes(n)){priceValue.textContent='Pricing will be confirmed by our team.';return;} let amount=Number(publicPricing[`bedroom_${n}`]||0); if(service.toLowerCase().includes('spring'))amount+=Number(publicPricing.spring_surcharge||0); let label=''; if(publicSpecial&&publicSpecial.active){const now=new Date();const start=publicSpecial.starts_on?new Date(publicSpecial.starts_on+'T00:00:00'):null;const end=publicSpecial.ends_on?new Date(publicSpecial.ends_on+'T23:59:59'):null;if((!start||now>=start)&&(!end||now<=end)){amount=publicSpecial.discount_type==='percent'?Math.max(0,amount-amount*Number(publicSpecial.discount_value)/100):Math.max(0,amount-Number(publicSpecial.discount_value));label=` · ${publicSpecial.name||'Special offer'} applied`;}} priceValue.textContent=`R${amount.toFixed(2)}${label}${service.toLowerCase().includes('spring')?' (includes spring-cleaning surcharge)':''}`; }
  if(db){ Promise.all([db.from('cleaning_pricing').select('*').eq('id',1).maybeSingle(),db.from('cleaning_specials').select('*').eq('id',1).eq('active',true).maybeSingle()]).then(([p,s])=>{if(p.data)publicPricing=p.data;if(s.data)publicSpecial=s.data;updatePricePreview();}); }
  bedroomSelect?.addEventListener('change',updatePricePreview); $('#serviceSelect')?.addEventListener('change',updatePricePreview);
  $('#bookingForm').addEventListener('submit', async e => {
    e.preventDefault(); if (!validCurrentStep()) return;
    const form=e.currentTarget, submit=$('#submitBooking'), data=new FormData(form);
    submit.disabled=true; submit.innerHTML='Sending request…'; $('#formError').textContent='';
    const booking={service:val(data,'service'),cleaners_count:Number(val(data,'cleaners_count')||1),team_size:Number(val(data,'cleaners_count')||1)===2?'Double Clean':'Standard Clean',property_type:val(data,'property_type'),property_size:val(data,'property_size'),bedrooms:val(data,'bedrooms'),frequency:val(data,'frequency'),preferred_date:val(data,'preferred_date'),preferred_time:val(data,'preferred_time'),alternative_date:val(data,'alternative_date')||null,special_requirements:val(data,'special_requirements'),customer_name:val(data,'customer_name'),phone:val(data,'phone'),email:val(data,'email'),whatsapp:val(data,'whatsapp')||null,address:val(data,'address'),suburb:val(data,'suburb'),city:val(data,'city'),status:'pending'};
    try {
      if (!db) throw new Error('The booking system is not connected yet. Please contact the business directly while setup is completed.');
      const {data: saved, error}=await db.rpc('submit_booking_request',{payload:booking});
      if(error) throw error;
      const ref=saved.reference || `CF-${String(saved.id).slice(0,8).toUpperCase()}`;
      // Email is sent by a server-side Supabase Edge Function when configured. A failed email must not undo a saved booking.
      try { await db.functions.invoke('booking-notification',{body:{bookingId:saved.id}}); } catch(err) { console.warn('Booking saved; notification function may not be deployed.',err); }
      document.querySelectorAll('#bookingForm .form-step').forEach(el=>el.classList.remove('active')); $('.form-progress').hidden=true; const successModal=$('#successState'); successModal.hidden=false; document.body.classList.add('booking-success-open'); $('#closeBookingSuccess')?.focus();
      $('#successMessage').textContent=`Your booking ${ref} has been submitted successfully. Our team will contact you to confirm availability and pricing.`;
      const wa=cfg.whatsappNumber ? `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(makeWhatsAppMessage(data,ref))}` : `https://wa.me/?text=${encodeURIComponent(makeWhatsAppMessage(data,ref))}`;
      $('#whatsappBooking').href=wa;
    } catch(err) { console.error(err); $('#formError').textContent=err.message || 'Something went wrong. Please try again or contact us directly.'; submit.disabled=false; submit.textContent='Send booking request'; }
  });
  const closeSuccess=()=>{const modal=$('#successState'); if(modal)modal.hidden=true; document.body.classList.remove('booking-success-open');};
  $('#closeBookingSuccess')?.addEventListener('click',closeSuccess);
  $('#successState')?.addEventListener('click',e=>{if(e.target.id==='successState')closeSuccess();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#successState')&&!$('#successState').hidden)closeSuccess();});
  // Public service list is editable in Supabase. If configured, replace the sample cards with active services.
  async function loadServices(){ if(!db || !$('#serviceGrid'))return; const {data,error}=await db.from('services').select('id,name,description,image_url').eq('active',true).order('sort_order'); if(error||!data?.length)return; const grid=$('#serviceGrid'); grid.innerHTML=''; data.forEach((s,i)=>{const card=document.createElement('article');card.className='service-card';const image=document.createElement('div');image.className='service-image';const img=document.createElement('img');img.src=s.image_url||'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80';img.alt=s.name;const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');image.append(img,num);const info=document.createElement('div');info.className='service-info';const h=document.createElement('h3');h.textContent=s.name;const p=document.createElement('p');p.textContent=s.description||'';const a=document.createElement('a');a.href='#book';a.textContent='Book this service ';const b=document.createElement('b');b.textContent='↗';a.append(b);a.addEventListener('click',()=>{const opt=[...$('#serviceSelect').options].find(o=>o.text===s.name);if(opt)$('#serviceSelect').value=s.name;});info.append(h,p,a);card.append(image,info);grid.append(card);}); }

})();
