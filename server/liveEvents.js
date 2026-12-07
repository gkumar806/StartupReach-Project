const clients = new Map()

function subscribe(userId, res) {
  const key = String(userId)
  if (!clients.has(key)) clients.set(key, new Set())
  clients.get(key).add(res)
  return () => {
    const set = clients.get(key)
    if (!set) return
    set.delete(res)
    if (set.size === 0) clients.delete(key)
  }
}

function emit(userId, event, data) {
  const set = clients.get(String(userId))
  if (!set || set.size === 0) return
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const res of set) {
    if (!res.destroyed) res.write(payload)
  }
}

function closeAll() {
  for (const set of clients.values()) {
    for (const res of set) {
      if (!res.destroyed) res.end()
    }
  }
  clients.clear()
}

module.exports = { subscribe, emit, closeAll }
