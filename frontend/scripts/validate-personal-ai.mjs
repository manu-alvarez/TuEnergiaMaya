import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONAL_MODEL, hasPersonalAiSession, personalChat } from '../src/services/personalAi.js';

const key = 'msb.personal.ai.session.v1';
let token = '';
let origin = 'https://manuelalvarez.dev';
Object.defineProperty(globalThis, 'location', { configurable: true, get: () => ({ origin }) });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: name => name === key ? token : null } });
let calls = [];
const messages = [{ role: 'user', content: 'Consulta de prueba' }];
function mock(responses) {
    calls = [];
    globalThis.fetch = async (url, opts) => {
        calls.push({url, opts});
        const data = responses.shift();
        if (!data) throw new Error('Solicitud inesperada');
        return {ok:data.ok, json:async()=>data.body};
    };
}
test('sin sesión: ni validación ni inferencia', async () => {
    token = ''; mock([]);
    assert.equal(hasPersonalAiSession(), false);
    await assert.rejects(personalChat(messages));
    assert.equal(calls.length, 0);
});
test('un origen distinto nunca accede al token', async () => {
    token = 'dummy'; origin = 'https://other.invalid'; mock([]);
    assert.equal(hasPersonalAiSession(), false);
    await assert.rejects(personalChat(messages));
    assert.equal(calls.length, 0);
    origin = 'https://manuelalvarez.dev';
});
test('sesión inválida: no transmite consulta', async () => {
    token = 'dummy'; mock([{ok:false}]);
    await assert.rejects(personalChat(messages));
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.endsWith('/models'));
    assert.equal(calls[0].opts.body, undefined);
});
test('modelo ausente: no transmite consulta', async () => {
    token = 'dummy'; mock([{ok:true,body:{data:[{id:'other'}]}}]);
    await assert.rejects(personalChat(messages));
    assert.equal(calls.length, 1);
});
test('sesión válida: modelo exacto, sin transmitir cookies ni secretos al público', async () => {
    token = 'dummy'; mock([{ok:true,body:{data:[{id:PERSONAL_MODEL}]}},{ok:true,body:{choices:[{message:{content:'Respuesta simulada'}}]}}]);
    assert.deepEqual(await personalChat(messages), {response:'Respuesta simulada'});
    assert.equal(calls.length, 2);
    assert.equal(calls[1].opts.credentials, 'omit');
    assert.equal(calls[1].opts.redirect, 'error');
    assert.equal(calls[1].opts.headers.Authorization, 'Bearer dummy');
    assert.equal(JSON.parse(calls[1].opts.body).model, PERSONAL_MODEL);
});
test('cuota agotada o pasarela caída: no reintenta otro proveedor', async () => {
    token = 'dummy'; mock([{ok:true,body:{data:[{id:PERSONAL_MODEL}]}},{ok:false}]);
    await assert.rejects(personalChat(messages), /No se ha recurrido a otra IA/);
    assert.equal(calls.length, 2);
});
test('desconectar durante preflight impide transmitir la consulta', async () => {
    token = 'dummy'; calls = [];
    globalThis.fetch = async (url,opts) => {
        calls.push({url,opts});
        token = '';
        return {ok:true,json:async()=>({data:[{id:PERSONAL_MODEL}]})};
    };
    await assert.rejects(personalChat(messages));
    assert.equal(calls.length, 1);
});
