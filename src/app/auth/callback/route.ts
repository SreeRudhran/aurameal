import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const next = searchParams.get('next') ?? '/'

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            const forwardedHost = request.headers.get('x-forwarded-host')
            const host = request.headers.get('host')

            // Prefer forwardedHost from Vercel edge reverse-proxy to avoid localhost redirects
            if (forwardedHost && !forwardedHost.includes('localhost')) {
                return NextResponse.redirect(`https://${forwardedHost}${next}`)
            }
            if (host && !host.includes('localhost') && !origin.includes('localhost')) {
                return NextResponse.redirect(`${origin}${next}`)
            }
            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    return NextResponse.redirect(`${origin}/login?error=auth_code_error`)
}