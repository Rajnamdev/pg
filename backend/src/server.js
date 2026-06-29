import 'dotenv/config'
import app from './app.js'

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log('')
  console.log('  🏠 BhopalPG Backend Running!')
  console.log(`  ──────────────────────────────────`)
  console.log(`  🔌 API:    http://localhost:${PORT}/api`)
  console.log(`  ❤️  Health: http://localhost:${PORT}/health`)
  console.log(`  🌍 Env:    ${process.env.NODE_ENV}`)
  console.log('  ──────────────────────────────────')
  console.log('')
})
