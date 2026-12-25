const { test } = require('node:test');
const assert = require('node:assert/strict');
const dns = require('node:dns/promises');

test('only a verified, unchanged draft can be forwarded', async t => {
  const old = process.env.BREVO_API_KEY;
  process.env.BREVO_API_KEY = 'test-only';
  t.after(()=>{ if (old) process.env.BREVO_API_KEY = old; else delete process.env.BREVO_API_KEY; });
  t.mock.method(dns,'resolveMx',async domain=>[{exchange:domain==='invalid.example'?'':'mail.example'}]);
  const contact = require('../api/contact.js');
  const sent = [];
  t.mock.method(global,'fetch',async (url,options)=>{
    assert.equal(url,'https://api.brevo.com/v3/smtp/email');
    sent.push(JSON.parse(options.body));
    return Response.json({messageId:'test-id'});
  });
  const draft = { email:'visitor@example.org', subject:'Hello', message:'Test message' };
  const post = async body=>{
    const res = {setHeader(){}, status(status){this.code=status;return this;}, json(data){return {status:this.code,...data};}};
    return contact({method:'POST',headers:{'content-type':'application/json'},body},res);
  };
  assert.equal((await post(draft)).status,400);
  assert.equal((await post({...draft,action:'send'})).status,410);
  for (const email of ['bad..name@gmail.com','a@bad-.org','abc@invalid.example','x@host','a@b.c\nBcc:x@y.com']) {
    assert.equal((await post({...draft,action:'request',email})).status,400);
  }
  assert.equal(sent.length,0);
  const {challenge} = await post({...draft,action:'request'});
  assert.equal(sent[0].to[0].email,draft.email);
  assert(!sent[0].textContent.includes(draft.message));
  const code = sent[0].textContent.match(/\b[A-F0-9]{10}\b/)[0];
  assert(!JSON.stringify(challenge).includes(code));
  const verify = {...draft,challenge,code,action:'verify'};
  assert.equal((await post({...verify,action:'send'})).status,410);
  assert.equal((await post({...draft,action:'send',authorization:challenge})).status,403);
  assert.equal((await post({...verify,challenge:{...challenge,expires:Date.now()-1}})).status,410);
  assert.equal((await post({...verify,code:'invalid'})).status,403);
  for(const field of ['email','subject','message']) {
    assert.equal((await post({...verify,[field]:'other@example.org'})).status,403);
  }
  const {authorization} = await post(verify);
  assert.ok(authorization?.proof);
  assert.notEqual(authorization.proof,challenge.proof);
  const send = {...draft,authorization,action:'send'};
  for(const field of ['email','subject','message']) {
    assert.equal((await post({...send,[field]:'other@example.org'})).status,403);
  }
  assert.equal((await post({...send,authorization:{...authorization,expires:Date.now()-1}})).status,410);
  assert.equal(sent.length,1);
  assert.equal((await post({...send,to:'other@example.org'})).ok,true);
  assert.equal(sent[1].to[0].email,'shivanshushukla2602@gmail.com');
  assert.equal(sent[1].replyTo.email,draft.email);
  assert.equal((await post(send)).status,409);
  assert.equal(sent.length,2);
});
