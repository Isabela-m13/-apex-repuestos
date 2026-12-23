import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

function localApiDevPlugin(): Plugin {
  return {
    name: 'local-api-dev',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      Object.assign(process.env, env)

      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        try {
          const chunks: Uint8Array[] = []
          for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
          }
          const rawBody = Buffer.concat(chunks).toString('utf-8')

          const mod = await server.ssrLoadModule('/api/chat.ts')
          const webReq = new Request('http://localhost/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: rawBody,
          })

          const webRes: Response = await mod.POST(webReq)
          res.statusCode = webRes.status
          webRes.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(await webRes.text())
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              error:
                err instanceof Error
                  ? err.message
                  : 'Error en el servidor local de /api/chat',
            })
          )
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), localApiDevPlugin()],
})