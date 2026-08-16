import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // Option to disable frontend telemetry via environment variable.
  // If not explicitly set to 'true', we log it by default (fail-safe log collection)
  // Or we could disable it by default. The user asked "pon una opcion para activarla... desactivaria pero no daria error"
  // Let's use process.env.ENABLE_FRONTEND_TELEMETRY === 'true' to enable it. 
  // Wait, if it's disabled, they won't see the error. Let's make it ENABLE_FRONTEND_TELEMETRY === 'false' to disable it, 
  // so it's on by default unless disabled. Wait, the user said: "una opcion para que en los logs del backoffice pueda activarla... desactivar y que la api se desactivaria"
  // So they want a feature flag. Let's make it so ENABLE_FRONTEND_TELEMETRY='true' enables it.

  if (process.env.ENABLE_FRONTEND_TELEMETRY !== 'true') {
    // If telemetry is disabled, simply return 200 OK without logging.
    return NextResponse.json({ success: true, status: 'disabled_via_config' });
  }

  try {
    const body = await request.json();
    
    // Log the error to stdout/stderr. Railway automatically captures this.
    console.error('============ FRONTEND TELEMETRY LOG ============');
    console.error(JSON.stringify(body, null, 2));
    console.error('================================================');

    return NextResponse.json({ success: true });
  } catch (err) {
    // Catch-all to ensure the frontend never receives a 500 from the telemetry endpoint itself.
    return NextResponse.json({ success: false, error: 'invalid_payload' }, { status: 400 });
  }
}
