const { Client, GatewayIntentBits } = require('discord.js')
const { createClient } = require('@supabase/supabase-js')

const discord = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
  ],
})

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

discord.once('ready', async () => {
  console.log(`Bot connecté : ${discord.user.tag}`)
  // Vider la table au démarrage pour repartir propre
  await supabase.from('discord_voice_states').delete().neq('user_id', '')
  console.log('Table discord_voice_states réinitialisée')
})

discord.on('voiceStateUpdate', async (oldState, newState) => {
  const userId = newState.id
  const username = newState.member?.displayName ?? newState.member?.user?.username
  if (!username) return

  if (newState.channel) {
    const { error } = await supabase.from('discord_voice_states').upsert({
      user_id:      userId,
      username,
      channel_id:   newState.channel.id,
      channel_name: newState.channel.name,
      updated_at:   new Date().toISOString(),
    }, { onConflict: 'user_id' })
    if (error) console.error('Upsert error:', error.message)
    else console.log(`[VOCAL] ${username} → #${newState.channel.name}`)
  } else {
    const { error } = await supabase.from('discord_voice_states').delete().eq('user_id', userId)
    if (error) console.error('Delete error:', error.message)
    else console.log(`[VOCAL] ${username} a quitté le vocal`)
  }
})

discord.login(process.env.DISCORD_BOT_TOKEN)
