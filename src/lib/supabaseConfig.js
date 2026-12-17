// Public Supabase settings. Both are meant to be shipped to browsers: the
// publishable key can't read or write BayarHub's tables (RLS, no policies);
// it is only used to listen for live "group changed" signals.
export const SUPABASE_URL = 'https://yflszfiglkfllihwhybo.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_aHzkf09FXvYV6SjfEwg0wg_TBgULJ88';

export const groupTopic = (code) => `group:${code}`;
