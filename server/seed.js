require('dotenv').config({ quiet: true })
const mongoose = require('mongoose')
const founders = require('./founders.json')
const { Founder } = require('./models')

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI in .env first.')
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DATABASE || 'startupreach',
    serverSelectionTimeoutMS: 8000
  })
  try {
    const result = await Founder.bulkWrite(
      founders.map(item => ({
        updateOne: { filter: { id: item.id }, update: { $set: item }, upsert: true }
      }))
    )
    console.log(`Seeded ${founders.length} founders (${result.upsertedCount} inserted, ${result.modifiedCount} updated).`)
  } finally {
    await mongoose.disconnect()
  }
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
