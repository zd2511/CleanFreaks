import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'https://esm.sh/resend@4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  try {
    // Read booking reference
    const body = await req.json();
    const bookingId = body.bookingId;

    // Validate UUID
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (typeof bookingId !== 'string' || !uuidRegex.test(bookingId)) {
      return jsonResponse(
        { error: 'Invalid booking reference.' },
        400,
      );
    }

    // Retrieve environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    const ownerEmail =
      Deno.env.get('BUSINESS_EMAIL_NOTIFICATION') ||
      'bookings@clean-freaks.co.za';

    const from =
      Deno.env.get('SENDING_EMAIL') ||
      'Clean Freaks <bookings@clean-freaks.co.za>';

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase environment configuration is incomplete.');
    }

    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY secret is missing.');
    }

    if (!ownerEmail || !from) {
      throw new Error('Email configuration is incomplete.');
    }

    // Connect to Supabase
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Retrieve booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .single();

    if (bookingError || !booking) {
      return jsonResponse(
        { error: 'Booking not found.' },
        404,
      );
    }

    if (!booking.email || !booking.customer_name) {
      throw new Error('Booking is missing customer email information.');
    }

    // Initialise Resend
    const resend = new Resend(resendApiKey);

    // Booking details
    const details = `
Booking Reference: ${booking.reference}

CUSTOMER DETAILS
Name: ${booking.customer_name}
Email: ${booking.email}
Phone: ${booking.phone}

SERVICE DETAILS
Service: ${booking.service}
Property Type: ${booking.property_type}
Property Size: ${booking.property_size || 'Not specified'}
Bedrooms: ${booking.bedrooms ?? '—'}
Bathrooms: ${booking.bathrooms ?? '—'}
Frequency: ${booking.frequency || 'Not specified'}

BOOKING PREFERENCES
Preferred Date: ${booking.preferred_date}
Preferred Time: ${booking.preferred_time}
Alternative Date: ${booking.alternative_date || 'Not specified'}

ADDRESS
${booking.address}
${booking.suburb}
${booking.city || ''}

SPECIAL REQUIREMENTS
${booking.special_requirements || 'None'}
`;

    // Send business notification
    const ownerResult = await resend.emails.send({
      from,
      to: ownerEmail,
      subject: `New Cleaning Booking Request - ${booking.reference}`,
      text: `
A new booking request has been received through the Clean Freaks website.

${details}

Please log in to your administration dashboard to review this booking.

Clean Freaks
`,
    });

    if (ownerResult.error) {
      console.error('Business notification failed:', ownerResult.error);
      throw new Error('Could not send the business notification.');
    }

    // Send customer acknowledgement
    const customerResult = await resend.emails.send({
      from,
      to: booking.email,
      subject: `We've Received Your Booking Request - ${booking.reference}`,
      text: `
Hi ${booking.customer_name},

Thank you for choosing Clean Freaks!

We've successfully received your cleaning booking request.

Your booking reference is:

${booking.reference}

Please note that your booking is NOT confirmed yet.

Our team will review your request and contact you to confirm availability and pricing.

YOUR BOOKING DETAILS

${details}

Thank you for choosing Clean Freaks.

Kind regards,
The Clean Freaks Team

bookings@clean-freaks.co.za
`,
    });

    if (customerResult.error) {
      console.error('Customer acknowledgement failed:', customerResult.error);
      throw new Error('Could not send the customer acknowledgement.');
    }

    // Successful response
    return jsonResponse({
      success: true,
      message: 'Booking notification emails sent successfully.',
      ownerEmailId: ownerResult.data?.id,
      customerEmailId: customerResult.data?.id,
    });

  } catch (error) {
    console.error('Booking notification error:', error);

    return jsonResponse(
      {
        success: false,
        error: 'The booking was saved, but notification emails could not be sent.',
      },
      500,
    );
  }
});
