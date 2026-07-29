import { createClient } from '@supabase/supabase-js';

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
   throw new Error('Faltan SUPABASE_URL / SUPABASE_SECRET_KEY en el entorno.');
}

// Cliente con la clave secreta: solo se usa server-side para verificar el JWT
// que el cliente manda en Authorization (auth.getUser), nunca se expone.
export const supabaseAdmin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
   auth: { persistSession: false, autoRefreshToken: false },
});
