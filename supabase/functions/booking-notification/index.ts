import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'https://esm.sh/resend@4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  try {
    const { bookingId } = await req.json();
    if (typeof bookingId !== 'string' || !/^[0-9a-f-]{36}$/i.test(bookingId)) {
      return new Response(JSON.stringify({ error: 'Invalid booking reference.' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: b, error } = await supabase.from('bookings').select('*').eq('id', bookingId).single();
    if (error || !b) return new Response(JSON.stringify({ error: 'Booking not found.' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
    const from = Deno.env.get('EMAIL_FROM') || 'Clean Freaks <bookings@your-verified-domain.com>';
    const ownerEmail = Deno.env.get('BUSINESS_NOTIFICATION_EMAIL');
    if (!ownerEmail) throw new Error('BUSINESS_NOTIFICATION_EMAIL secret is missing.');
    const details = `Reference: ${b.reference}\nCustomer: ${b.customer_name}\nEmail: ${b.email}\nPhone: ${b.phone}\nService: ${b.service}\nProperty: ${b.property_type} (${b.property_size || 'size not specified'})\nBedrooms / bathrooms: ${b.bedrooms || '—'} / ${b.bathrooms || '—'}\nFrequency: ${b.frequency || '—'}\nPreferred date: ${b.preferred_date}\nPreferred time: ${b.preferred_time}\nAlternative date: ${b.alternative_date || '—'}\nAddress: ${b.address}, ${b.suburb}, ${b.city || ''}\nSpecial requirements: ${b.special_requirements || 'None'}`;
    const owner = await resend.emails.send({ from, to: ownerEmail, subject: `New booking request · ${b.reference}`, text: `A new Clean Freaks booking request has arrived.\n\n${details}\n\nReview it in your admin dashboard.` });
    const customer = await resend.emails.send({ from, to: b.email, subject: `We received your Clean Freaks request · ${b.reference}`, text: `Hi ${b.customer_name},\n\nThank you for choosing Clean Freaks. We have received your booking request. It is not confirmed yet; our team will contact you to confirm availability and pricing.\n\n${details}\n\nThank you,\nClean Freaks` });
    return new Response(JSON.stringify({ ok: true, ownerEmailId: owner.data?.id, customerEmailId: customer.data?.id }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: 'Booking saved, but notification email could not be sent.' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
