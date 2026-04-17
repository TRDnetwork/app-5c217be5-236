let channels = [];

export function setupRealtime(supabase, onChange) {
  // Clean up any existing channels
  teardownRealtime();

  // Subscribe to profiles
  const profileChannel = supabase
    .channel('profiles-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_2139_profiles'
      },
      (payload) => onChange(payload)
    )
    .subscribe();

  // Subscribe to subscriptions
  const subscriptionChannel = supabase
    .channel('subscriptions-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_2139_subscriptions'
      },
      (payload) => onChange(payload)
    )
    .subscribe();

  channels.push(profileChannel, subscriptionChannel);
}

export function teardownRealtime() {
  channels.forEach(channel => {
    channel.unsubscribe();
  });
  channels = [];
}