import { createClient } from '@supabase/supabase-js';
import { config, missingConfig } from './config.js';

// null when the build has no Supabase settings: App shows a configuration screen instead.
export const supabase =
  missingConfig.length === 0
    ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true },
      })
    : null;
