import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const executeCode = (code, language = 'python') =>
  client.post('/execute', { code, language })

export const traceCode = (code, language = 'python') =>
  client.post('/trace', { code, language })

export const explainCode = (code, steps, dsaEvents, vizEvents = [], codeEvents = []) =>
  client.post('/explain', { code, steps, dsa_events: dsaEvents, viz_events: vizEvents, code_events: codeEvents })

export default client
