// Live updates for a group page: the server broadcasts "changed" after every write.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, groupTopic } from './supabaseConfig.js';

let client;

/** Calls onChange whenever the group changes. Returns an unsubscribe function. */
export function subscribe(code, onChange) {
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let t;
  const ch = client
    .channel(groupTopic(code))
    .on('broadcast', { event: 'changed' }, () => {
      clearTimeout(t);
      t = setTimeout(onChange, 150); // one reload for a burst of writes
    })
    .subscribe();
  return () => {
    clearTimeout(t);
    client.removeChannel(ch);
  };
}
