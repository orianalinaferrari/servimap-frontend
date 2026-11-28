// QA exclusivo de loopback: contrato simulado, archivos y cuentas ficticios.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { crearApiSimulada, CUENTAS_QA, idQA } from '../../scripts/qa/api-simulada.mjs'
import { ejecutarRecorridoDemo } from '../../scripts/qa/runner-demo.mjs'
import { iniciarServidorQa } from './helpers/servidorQa.mjs'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1X8AAAAASUVORK5CYII=', 'base64')
const carpeta = mkdtempSync(path.join(tmpdir(), 'servimap-foto-fixture-'))
const archivo = path.join(carpeta, 'foto-ficticia.png')
writeFileSync(archivo, png)
for (const rol of ['CLIENTE', 'PRESTADOR']) {
  const fixture = crearApiSimulada()
  const sesion = fixture.responder({ method: 'POST', url: 'http://localhost/api/auth/login', body: CUENTAS_QA[rol] })
  assert.equal(sesion.status, 200)
  let foto = null, subidas = 0, eliminaciones = 0, webOrigin, apiOrigin
  const servidor = createServer(async (req, res) => {
    if (req.headers.host !== new URL(apiOrigin).host || (req.headers.origin && req.headers.origin !== webOrigin)) { res.writeHead(403).end(); return }
    res.setHeader('Access-Control-Allow-Origin', webOrigin)
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS')
    res.setHeader('Cache-Control', 'no-store')
    if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
    try {
      const ruta = new URL(req.url, apiOrigin).pathname
      if (ruta === '/api/foto-fixture.png') { res.writeHead(200, { 'Content-Type': 'image/png' }).end(png); return }
      const partes = []
      for await (const parte of req) partes.push(parte)
      const bytes = Buffer.concat(partes)
      let resultado
      if (ruta === '/api/auth/me/foto') {
        assert.equal(req.headers.authorization, `Bearer ${sesion.body.token}`, 'JWT de fixture autorizado')
        if (req.method === 'PUT') {
          assert.equal(req.headers['content-type'], 'image/png', 'MIME real')
          assert.ok(bytes.equals(png), 'Body binario exacto, sin JSON ni multipart')
          subidas++; foto = `${apiOrigin}/api/foto-fixture.png?v=${subidas}`
        } else { assert.equal(req.method, 'DELETE'); assert.equal(bytes.length, 0); eliminaciones++; foto = null }
        resultado = { status: 200, body: { fotoPerfil: foto } }
      } else {
        resultado = fixture.responder({ method: req.method, url: new URL(req.url, apiOrigin).href, headers: req.headers, body: bytes.length ? JSON.parse(bytes) : undefined })
        if (ruta === '/api/auth/me' && resultado.status === 200) resultado.body = { ...resultado.body, numero: rol === 'CLIENTE' ? 101 : 202, fotoPerfil: foto }
        if (ruta === '/api/solicitudes' && req.method === 'GET' && resultado.status === 200) resultado.body = [{ id: idQA(601), numero: 301, cliente: { id: idQA(1), numero: 101, nombre: 'Cliente QA' }, estado: 'PENDIENTE', descripcion: 'Trabajo ficticio para número público', fechaCreacion: '2026-11-28T12:00:00Z', oficio: { nombre: 'Plomería' } }]
      }
      res.writeHead(resultado.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(resultado.body))
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: 'Contrato simulado no verificado' }))
    }
  })
  await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve))
  apiOrigin = `http://127.0.0.1:${servidor.address().port}`
  const web = await iniciarServidorQa({ root: process.cwd(), apiOrigin })
  webOrigin = web.url
  const ruta = `/${rol.toLowerCase()}/perfil`
  try {
    await ejecutarRecorridoDemo({ nombre: `numeros-fotos-${rol.toLowerCase()}`, apiOrigin, url: web.url + '/login', recorrido: async ({ cdp, ev, go, until, click, screens, check }) => {
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `sessionStorage.setItem('servimap-jwt',${JSON.stringify(sesion.body.token)})` })
      await cdp('Page.navigate', { url: web.url + ruta })
      await until('!!document.querySelector("input[type=file]")', 'Perfil autenticado')
      check(await ev(`document.body.innerText.includes('Número de cuenta') && document.body.innerText.includes('${rol === 'CLIENTE' ? 101 : 202}')`), 'Número público de cuenta')
      check(await ev('document.querySelector("input[type=file]").labels.length===1'), 'Archivo etiquetado')
      async function seleccionar() {
        const documento = await cdp('DOM.getDocument')
        const entrada = await cdp('DOM.querySelector', { nodeId: documento.root.nodeId, selector: 'input[type=file]' })
        await cdp('DOM.setFileInputFiles', { nodeId: entrada.nodeId, files: [archivo] })
      }
      await seleccionar(); await screens('foto-seleccionada')
      await click('Subir foto')
      await until('document.body.innerText.includes("Foto actualizada en el servidor.")', 'Subida confirmada')
      check(subidas === 1, 'PUT binario único y MIME comprobados')
      await until('document.querySelector(".avatar-sesion img")?.naturalWidth===1 && document.querySelector(".prestador-avatar img")?.naturalWidth===1', 'Foto en header y perfil')
      await seleccionar(); await click('Reemplazar foto')
      await until('document.querySelector(".avatar-sesion img")?.src.includes("v=2")', 'Reemplazo confirmado')
      await cdp('Page.navigate', { url: web.url + ruta })
      await until('!!document.querySelector(".avatar-sesion img")', 'Foto tras recarga')
      check(await ev('document.querySelector(".avatar-sesion img").src.includes("v=2")'), 'Foto recuperada tras recarga simulada')
      await click('Eliminar foto')
      await until('document.body.innerText.includes("Foto eliminada en el servidor.")', 'DELETE confirmado')
      check(await ev('!document.querySelector(".avatar-sesion img") && !document.querySelector(".prestador-avatar img")'), 'Iniciales después de eliminar')
      check(eliminaciones === 1 && subidas === 2, 'Operaciones confirmadas sin duplicados')
      await go(`/${rol.toLowerCase()}/solicitudes`, '!!document.querySelector("article")')
      check(await ev('document.body.innerText.includes("Número de solicitud: 301") && document.body.innerText.includes("Número de cliente: 101")'), 'Números en listado')
      await click('Ver detalle')
      check(await ev('document.body.innerText.includes("Número de solicitud") && !document.body.innerText.includes("00000000-0000-")'), 'Detalle sin UUID visible')
      check(await ev('!localStorage.length && sessionStorage.length===1'), 'Sin almacenamiento adicional de fotos')
      return 'Cuenta, foto binaria y números públicos ' + rol + ', API simulada'
    } })
    assert.equal(process.exitCode || 0, 0)
  } finally {
    await web.server.close()
    await new Promise(resolve => servidor.close(resolve))
  }
}
